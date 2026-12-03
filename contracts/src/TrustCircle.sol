// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice EIP-3009 (USDC-style) signed transfers. tUSD8 on Aevum implements this.
interface IERC3009 {
    function receiveWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external;
}

/// @title TrustCircle
/// @notice Rotating savings circles (ajo / esusu / tontine) in a stablecoin, with no collector
///         holding the money. Every member pays `contribution` each round; one member takes the
///         whole pot per round, in join order, until everyone has been paid once.
/// @dev Safety rules:
///      - Joining locks a deposit of one contribution. If a member misses a round, their deposit
///        covers it, so that round's recipient is still paid in full.
///      - If the deposit is already used up, the shortfall becomes a debt to that round's
///        recipient, taken out of the defaulter's own payout when their turn comes.
///      - Nobody can move the pot: `settle` only pays the member whose turn it is, and anyone can
///        call it once everyone has paid or the round deadline has passed.
///      - Payouts and refunds are credited to `owed` and pulled with `withdraw` (or `withdrawFor`,
///        which anyone may call but which only pays the owner), so one member who can't receive
///        tokens can't freeze the circle.
contract TrustCircle {
    using SafeERC20 for IERC20;

    uint256 public constant MIN_MEMBERS = 2;
    uint256 public constant MAX_MEMBERS = 20;
    uint256 public constant MIN_ROUND = 1 minutes; // short rounds keep demos quick
    uint256 public constant MAX_NAME = 48; // bytes

    struct Circle {
        address creator;
        uint96 contribution;
        uint32 roundDuration;
        uint8 size;
        uint8 round; // current round, 0-based; the recipient is members[round]
        uint64 deadline; // 0 while the circle is still filling up
        bool finished;
    }

    struct Debt {
        address to;
        uint96 amount;
    }

    IERC20 public immutable token;
    uint256 public circleCount;

    mapping(uint256 id => Circle) private _circles;
    mapping(uint256 id => string) public nameOf;
    mapping(uint256 id => address[]) private _members;
    mapping(uint256 id => mapping(address => bool)) public isMember;
    mapping(uint256 id => mapping(address => uint256)) public depositOf;
    mapping(uint256 id => mapping(address => uint256)) public missedRounds;
    mapping(uint256 id => mapping(uint256 round => mapping(address => bool))) public hasPaid;
    mapping(uint256 id => mapping(address => Debt[])) private _debts;
    mapping(address => uint256) public owed;

    event CircleCreated(
        uint256 indexed id, address indexed creator, string name, uint256 contribution, uint256 size, uint256 roundDuration
    );
    event Joined(uint256 indexed id, address indexed member);
    event Left(uint256 indexed id, address indexed member);
    event Started(uint256 indexed id, uint256 deadline);
    event Contributed(uint256 indexed id, uint256 indexed round, address indexed member, uint256 amount);
    event Missed(uint256 indexed id, uint256 indexed round, address indexed member, uint256 coveredByDeposit);
    event DebtRepaid(uint256 indexed id, address indexed from, address indexed to, uint256 amount);
    event PaidOut(uint256 indexed id, uint256 indexed round, address indexed recipient, uint256 amount);
    event Finished(uint256 indexed id);
    event Withdrawn(address indexed account, uint256 amount);

    error BadParams();
    error UnknownCircle();
    error NotFilling();
    error NotRunning();
    error AlreadyMember();
    error NotMember();
    error AlreadyPaid();
    error RoundStillOpen();
    error NothingOwed();

    constructor(IERC20 token_) {
        if (address(token_) == address(0)) revert BadParams();
        token = token_;
    }

    // ---------- filling up ----------

    /// @notice Create a circle and join it as the first member. Approve `contribution` first.
    function createCircle(string calldata name, uint96 contribution, uint8 size, uint32 roundDuration)
        external
        returns (uint256 id)
    {
        uint256 len = bytes(name).length;
        if (
            len == 0 || len > MAX_NAME || contribution == 0 || size < MIN_MEMBERS || size > MAX_MEMBERS
                || roundDuration < MIN_ROUND
        ) revert BadParams();
        id = ++circleCount;
        _circles[id] = Circle(msg.sender, contribution, roundDuration, size, 0, 0, false);
        nameOf[id] = name;
        emit CircleCreated(id, msg.sender, name, contribution, size, roundDuration);
        _join(id, msg.sender);
        token.safeTransferFrom(msg.sender, address(this), contribution);
    }

    /// @notice Join with a deposit of one contribution. Approve `contribution` first.
    function join(uint256 id) external {
        _join(id, msg.sender);
        token.safeTransferFrom(msg.sender, address(this), _circles[id].contribution);
    }

    /// @notice Gasless join: `member` signs an EIP-3009 ReceiveWithAuthorization for one
    ///         contribution with nonce `joinNonce(id, member)`, and anyone submits it.
    function joinWithAuthorization(
        uint256 id,
        address member,
        uint256 validAfter,
        uint256 validBefore,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        _join(id, member);
        _pull(member, _circles[id].contribution, validAfter, validBefore, joinNonce(id, member), v, r, s);
    }

    /// @notice Leave before the circle starts and get the deposit back.
    function leave(uint256 id) external {
        Circle storage c = _get(id);
        if (c.deadline != 0) revert NotFilling();
        if (!isMember[id][msg.sender]) revert NotMember();

        address[] storage m = _members[id];
        uint256 n = m.length;
        for (uint256 i; i < n; ++i) {
            if (m[i] == msg.sender) {
                for (uint256 j = i; j + 1 < n; ++j) m[j] = m[j + 1]; // keep join order
                m.pop();
                break;
            }
        }
        isMember[id][msg.sender] = false;
        owed[msg.sender] += depositOf[id][msg.sender];
        depositOf[id][msg.sender] = 0;
        emit Left(id, msg.sender);
    }

    // ---------- running ----------

    /// @notice Pay this round's contribution. Approve `contribution` first.
    function contribute(uint256 id) external {
        uint256 amount = _contribute(id, msg.sender);
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    /// @notice Gasless contribution: `member` signs with nonce `contributionNonce(id, round, member)`.
    function contributeWithAuthorization(
        uint256 id,
        address member,
        uint256 validAfter,
        uint256 validBefore,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        uint8 round = _circles[id].round;
        uint256 amount = _contribute(id, member);
        _pull(member, amount, validAfter, validBefore, contributionNonce(id, round, member), v, r, s);
    }

    /// @notice Close the current round and pay its recipient. Anyone can call it once every member
    ///         has paid or the deadline has passed. Missed payments are covered by deposits first.
    function settle(uint256 id) external {
        Circle storage c = _get(id);
        if (c.deadline == 0 || c.finished) revert NotRunning();

        uint256 r = c.round;
        uint256 contribution = c.contribution;
        address[] storage m = _members[id];
        address recipient = m[r];
        uint256 n = m.length;
        bool allPaid = true;
        for (uint256 i; i < n; ++i) {
            if (!hasPaid[id][r][m[i]]) allPaid = false;
        }
        if (!allPaid && block.timestamp <= c.deadline) revert RoundStillOpen();

        uint256 pot;
        for (uint256 i; i < n; ++i) {
            address a = m[i];
            if (hasPaid[id][r][a]) {
                pot += contribution;
                continue;
            }
            uint256 dep = depositOf[id][a];
            uint256 covered = dep < contribution ? dep : contribution;
            depositOf[id][a] = dep - covered;
            pot += covered;
            missedRounds[id][a] += 1;
            if (covered < contribution && a != recipient) {
                _debts[id][a].push(Debt(recipient, uint96(contribution - covered)));
            }
            emit Missed(id, r, a, covered);
        }

        // A recipient who left others short in earlier rounds repays them out of this pot.
        Debt[] storage debts = _debts[id][recipient];
        for (uint256 i; i < debts.length && pot > 0; ++i) {
            uint256 amt = debts[i].amount < pot ? debts[i].amount : pot;
            pot -= amt;
            owed[debts[i].to] += amt;
            emit DebtRepaid(id, recipient, debts[i].to, amt);
        }
        delete _debts[id][recipient];

        owed[recipient] += pot;
        emit PaidOut(id, r, recipient, pot);

        if (r + 1 == n) {
            c.finished = true;
            for (uint256 i; i < n; ++i) {
                owed[m[i]] += depositOf[id][m[i]];
                depositOf[id][m[i]] = 0;
            }
            emit Finished(id);
        } else {
            c.round = uint8(r + 1);
            c.deadline = uint64(block.timestamp + c.roundDuration);
        }
    }

    /// @notice Send everything you are owed (payouts, refunds, repaid debts) across all circles.
    function withdraw() external {
        _withdraw(msg.sender);
    }

    /// @notice Send everything `account` is owed to `account`. Anyone can call it (e.g. a relayer
    ///         paying the gas), but the money can only ever go to its owner.
    function withdrawFor(address account) external {
        _withdraw(account);
    }

    // ---------- views ----------

    function circleOf(uint256 id) external view returns (Circle memory) {
        return _circles[id];
    }

    function membersOf(uint256 id) external view returns (address[] memory) {
        return _members[id];
    }

    function debtsOf(uint256 id, address member) external view returns (Debt[] memory) {
        return _debts[id][member];
    }

    /// @notice The EIP-3009 nonce `member` signs to join circle `id` gaslessly.
    function joinNonce(uint256 id, address member) public view returns (bytes32) {
        return keccak256(abi.encode(address(this), "join", id, member));
    }

    /// @notice The EIP-3009 nonce `member` signs to pay `round` of circle `id` gaslessly.
    function contributionNonce(uint256 id, uint256 round, address member) public view returns (bytes32) {
        return keccak256(abi.encode(address(this), "pay", id, round, member));
    }

    // ---------- internals ----------

    function _get(uint256 id) private view returns (Circle storage c) {
        c = _circles[id];
        if (c.size == 0) revert UnknownCircle();
    }

    function _join(uint256 id, address member) private {
        Circle storage c = _get(id);
        if (c.deadline != 0) revert NotFilling();
        if (isMember[id][member]) revert AlreadyMember();
        isMember[id][member] = true;
        depositOf[id][member] = c.contribution;
        _members[id].push(member);
        emit Joined(id, member);
        if (_members[id].length == c.size) {
            c.deadline = uint64(block.timestamp + c.roundDuration);
            emit Started(id, c.deadline);
        }
    }

    function _contribute(uint256 id, address member) private returns (uint256 amount) {
        Circle storage c = _get(id);
        if (c.deadline == 0 || c.finished) revert NotRunning();
        if (!isMember[id][member]) revert NotMember();
        if (hasPaid[id][c.round][member]) revert AlreadyPaid();
        hasPaid[id][c.round][member] = true;
        amount = c.contribution;
        emit Contributed(id, c.round, member, amount);
    }

    function _withdraw(address account) private {
        uint256 amount = owed[account];
        if (amount == 0) revert NothingOwed();
        owed[account] = 0;
        emit Withdrawn(account, amount);
        token.safeTransfer(account, amount);
    }

    function _pull(
        address from,
        uint256 amount,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) private {
        // receiveWithAuthorization: only this contract can redeem the signature, so nobody can
        // front-run it into a plain transfer.
        IERC3009(address(token)).receiveWithAuthorization(
            from, address(this), amount, validAfter, validBefore, nonce, v, r, s
        );
    }
}

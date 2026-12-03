// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TrustCircle} from "../src/TrustCircle.sol";
import {MockUSD8} from "../src/mocks/MockUSD8.sol";
import {Signing} from "./Signing.sol";

contract TrustCircleTest is Test {
    MockUSD8 token;
    TrustCircle tc;
    address ada;
    uint256 adaKey;
    address bayo = makeAddr("bayo");
    address chidi = makeAddr("chidi");
    address relayer = makeAddr("relayer");

    uint96 constant C = 10e6; // 10 tUSD8 per round
    uint32 constant ROUND = 1 days;

    function setUp() public {
        (ada, adaKey) = makeAddrAndKey("ada");
        token = new MockUSD8();
        tc = new TrustCircle(IERC20(address(token)));
        address[3] memory all = [ada, bayo, chidi];
        for (uint256 i; i < 3; ++i) {
            token.mint(all[i], 100e6);
            vm.prank(all[i]);
            token.approve(address(tc), type(uint256).max);
        }
    }

    function _fullCircle() internal returns (uint256 id) {
        vm.prank(ada);
        id = tc.createCircle("Lagos Ajo", C, 3, ROUND);
        vm.prank(bayo);
        tc.join(id);
        vm.prank(chidi);
        tc.join(id);
    }

    function _payAll(uint256 id) internal {
        vm.prank(ada);
        tc.contribute(id);
        vm.prank(bayo);
        tc.contribute(id);
        vm.prank(chidi);
        tc.contribute(id);
    }

    function test_fullRotation_everyonePaidOnceAndDepositsBack() public {
        uint256 id = _fullCircle();
        assertEq(tc.circleOf(id).deadline, block.timestamp + ROUND, "starts when full");
        assertEq(tc.nameOf(id), "Lagos Ajo");

        for (uint256 r; r < 3; ++r) {
            _payAll(id);
            tc.settle(id); // all paid: no need to wait for the deadline
        }
        assertTrue(tc.circleOf(id).finished);
        // each got the 30 pot once + their 10 deposit back, after paying in 3 x 10 + 10 deposit
        assertEq(tc.owed(ada), 40e6);
        assertEq(tc.owed(bayo), 40e6);
        assertEq(tc.owed(chidi), 40e6);

        vm.prank(ada);
        tc.withdraw();
        assertEq(token.balanceOf(ada), 100e6);
        assertEq(tc.owed(ada), 0);
    }

    function test_missedPayment_coveredByDeposit() public {
        uint256 id = _fullCircle();
        vm.prank(ada);
        tc.contribute(id);
        vm.prank(bayo);
        tc.contribute(id);
        // chidi skips round 0

        vm.expectRevert(TrustCircle.RoundStillOpen.selector);
        tc.settle(id);

        vm.warp(block.timestamp + ROUND + 1);
        tc.settle(id);
        assertEq(tc.owed(ada), 30e6, "recipient still gets the full pot");
        assertEq(tc.depositOf(id, chidi), 0);
        assertEq(tc.missedRounds(id, chidi), 1);
    }

    function test_defaulterRepaysDebtFromOwnPayout() public {
        uint256 id = _fullCircle();
        // chidi (last in line) misses rounds 0 and 1
        for (uint256 r; r < 2; ++r) {
            vm.prank(ada);
            tc.contribute(id);
            vm.prank(bayo);
            tc.contribute(id);
            vm.warp(block.timestamp + ROUND + 1);
            tc.settle(id);
        }
        assertEq(tc.owed(ada), 30e6, "round 0 covered by chidi's deposit");
        assertEq(tc.owed(bayo), 20e6, "round 1 short by 10");
        assertEq(tc.debtsOf(id, chidi).length, 1);

        _payAll(id);
        tc.settle(id);
        assertEq(tc.owed(bayo), 30e6 + 10e6, "made whole + deposit back");
        assertEq(tc.owed(chidi), 20e6, "pot minus the 10 debt, no deposit left");
        assertEq(tc.owed(ada), 30e6 + 10e6);
        // the contract holds exactly what it owes
        assertEq(token.balanceOf(address(tc)), tc.owed(ada) + tc.owed(bayo) + tc.owed(chidi));
    }

    function test_leaveBeforeStart_refundsAndKeepsOrder() public {
        vm.prank(ada);
        uint256 id = tc.createCircle("Lagos Ajo", C, 3, ROUND);
        vm.prank(bayo);
        tc.join(id);
        vm.prank(ada);
        tc.leave(id);

        address[] memory m = tc.membersOf(id);
        assertEq(m.length, 1);
        assertEq(m[0], bayo);
        assertEq(tc.owed(ada), C);
        assertFalse(tc.isMember(id, ada));
    }

    function test_cannotLeaveOrJoinOnceStarted() public {
        uint256 id = _fullCircle();
        vm.prank(ada);
        vm.expectRevert(TrustCircle.NotFilling.selector);
        tc.leave(id);
        vm.expectRevert(TrustCircle.NotFilling.selector);
        tc.join(id);
    }

    function test_rules() public {
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("Lagos Ajo", C, 1, ROUND);
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("Lagos Ajo", C, 21, ROUND);
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("Lagos Ajo", 0, 3, ROUND);
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("Lagos Ajo", C, 3, 59);
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("", C, 3, ROUND);
        vm.expectRevert(TrustCircle.BadParams.selector);
        tc.createCircle("this circle name is far too long to fit in 48 bytes", C, 3, ROUND);

        uint256 id = _fullCircle();
        vm.prank(ada);
        tc.contribute(id);
        vm.prank(ada);
        vm.expectRevert(TrustCircle.AlreadyPaid.selector);
        tc.contribute(id);
        vm.prank(relayer);
        vm.expectRevert(TrustCircle.NotMember.selector);
        tc.contribute(id);
        vm.expectRevert(TrustCircle.UnknownCircle.selector);
        tc.settle(99);
        vm.prank(relayer);
        vm.expectRevert(TrustCircle.NothingOwed.selector);
        tc.withdraw();
    }

    function test_gaslessContribution_boundToRoundAndMember() public {
        uint256 id = _fullCircle();
        uint256 before = block.timestamp + 1 hours;
        Signing.Auth memory a = Signing.Auth(ada, address(tc), C, 0, before, tc.contributionNonce(id, 0, ada));
        (uint8 v, bytes32 r, bytes32 s) = Signing.signReceive(vm, adaKey, token.DOMAIN_SEPARATOR(), a);

        // a relayer can't credit the signature to someone else
        vm.prank(relayer);
        vm.expectRevert(MockUSD8.InvalidSignature.selector);
        tc.contributeWithAuthorization(id, bayo, 0, before, v, r, s);

        vm.prank(relayer);
        tc.contributeWithAuthorization(id, ada, 0, before, v, r, s);
        assertTrue(tc.hasPaid(id, 0, ada));
        assertEq(token.balanceOf(ada), 100e6 - 2 * C);
    }

    function test_gaslessJoin() public {
        vm.prank(bayo);
        uint256 id = tc.createCircle("Lagos Ajo", C, 2, ROUND);
        uint256 before = block.timestamp + 1 hours;
        Signing.Auth memory a = Signing.Auth(ada, address(tc), C, 0, before, tc.joinNonce(id, ada));
        (uint8 v, bytes32 r, bytes32 s) = Signing.signReceive(vm, adaKey, token.DOMAIN_SEPARATOR(), a);

        vm.prank(relayer);
        tc.joinWithAuthorization(id, ada, 0, before, v, r, s);
        assertTrue(tc.isMember(id, ada));
        assertGt(tc.circleOf(id).deadline, 0, "full circle starts");
    }

    function test_withdrawFor_anyoneCanTrigger_onlyOwnerIsPaid() public {
        uint256 id = _fullCircle();
        _payAll(id);
        tc.settle(id);
        assertEq(tc.owed(ada), 30e6);

        uint256 before = token.balanceOf(ada);
        vm.prank(relayer); // a stranger pays the gas
        tc.withdrawFor(ada);
        assertEq(token.balanceOf(ada), before + 30e6, "money went to its owner");
        assertEq(token.balanceOf(relayer), 0, "caller gets nothing");
        assertEq(tc.owed(ada), 0);

        vm.expectRevert(TrustCircle.NothingOwed.selector);
        tc.withdrawFor(ada);
    }
}

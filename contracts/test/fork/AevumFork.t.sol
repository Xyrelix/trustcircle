// SPDX-License-Identifier: MIT
// Adapted from Aevum Starter Kit (MIT, PQA Labs), test/fork/AevumFork.t.sol
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TrustCircle} from "../../src/TrustCircle.sol";
import {Signing} from "../Signing.sol";

interface ITUSD8 is IERC20 {
    function DOMAIN_SEPARATOR() external view returns (bytes32);
}

/// @notice TrustCircle against the REAL tUSD8 on a local fork of Aevum testnet. `deal` writes
///         balances into the fork only. Run with: forge test --match-path 'test/fork/*' --fork-url aevum
contract AevumForkTest is Test {
    ITUSD8 constant TUSD8 = ITUSD8(0x456569838f1d43009A91ebA4263147Afd7233483);

    function test_realTusd8_gaslessCircle() public {
        assertEq(block.chainid, 44005, "run with --fork-url aevum");
        TrustCircle tc = new TrustCircle(TUSD8);
        (address ada, uint256 adaKey) = makeAddrAndKey("ada");
        address bayo = makeAddr("bayo");
        deal(address(TUSD8), ada, 20e6);
        deal(address(TUSD8), bayo, 20e6);

        vm.startPrank(bayo);
        TUSD8.approve(address(tc), type(uint256).max);
        uint256 id = tc.createCircle("Fork Ajo", 5e6, 2, 1 hours);
        vm.stopPrank();

        // ada joins and pays round 0 without sending a transaction herself
        uint256 before = block.timestamp + 1 hours;
        (uint8 v, bytes32 r, bytes32 s) = _sign(adaKey, ada, address(tc), tc.joinNonce(id, ada), before);
        tc.joinWithAuthorization(id, ada, 0, before, v, r, s);
        (v, r, s) = _sign(adaKey, ada, address(tc), tc.contributionNonce(id, 0, ada), before);
        tc.contributeWithAuthorization(id, ada, 0, before, v, r, s);

        vm.prank(bayo);
        tc.contribute(id);
        tc.settle(id);

        assertEq(tc.owed(bayo), 10e6, "bayo, first in line, takes the pot");
        vm.prank(bayo);
        tc.withdraw();
        assertEq(TUSD8.balanceOf(bayo), 20e6 - 5e6 - 5e6 + 10e6);
    }

    function _sign(uint256 key, address from, address to, bytes32 nonce, uint256 before)
        internal
        view
        returns (uint8, bytes32, bytes32)
    {
        return Signing.signReceive(vm, key, TUSD8.DOMAIN_SEPARATOR(), Signing.Auth(from, to, 5e6, 0, before, nonce));
    }
}

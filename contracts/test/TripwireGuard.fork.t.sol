// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Circuits} from "../script/Circuits.sol";
import {FeatureExtractor} from "../src/FeatureExtractor.sol";
import {TradeSim, IERC20} from "../src/TradeSim.sol";
import {TripwireGuard, ITapeoutProcessor} from "../src/TripwireGuard.sol";
import {TrapToken} from "./TrapToken.sol";

interface IV2FactoryCreate {
    function createPair(address, address) external returns (address);
}

interface IV2RouterLiq {
    function addLiquidity(
        address,
        address,
        uint256,
        uint256,
        uint256,
        uint256,
        address,
        uint256
    ) external returns (uint256, uint256, uint256);
}

/// End to end on an X Layer fork: real processor, real circuits, real DEX pools.
contract TripwireGuardForkTest is Test, Circuits {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;
    address constant UNIV2_FACTORY = 0xDf38F24fE153761634Be942F9d859f3DBA857E95;
    address constant UNIV2_ROUTER = 0x182a927119D56008d921126764bF884221b10f59;
    address constant UNIV3_FACTORY = 0x4B2ab38DBF28D31D467aA8993f6c2585981D6804;

    TripwireGuard guard;
    address scammer = makeAddr("scammer");
    address user = makeAddr("user");

    // The test contract holds transistors (ERC-1155) before taping out.
    function onERC1155Received(address, address, uint256, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC1155Received.selector;
    }

    function setUp() public {
        vm.createSelectFork("xlayer");
        vm.deal(address(this), 10 ether);
        uint256 cost = tapeoutCost(ORDERGUARD);
        emit log_named_decimal_uint("tape-out cost (OKB)", cost, 18);
        uint256[4] memory ids = tapeoutAll(ORDERGUARD);

        TradeSim sim = new TradeSim();
        deal(WOKB, address(sim), 0.01 ether);
        TripwireGuard.Venue[] memory venues = new TripwireGuard.Venue[](2);
        venues[0] = TripwireGuard.Venue(POTATO_FACTORY, POTATO_ROUTER);
        venues[1] = TripwireGuard.Venue(UNIV2_FACTORY, UNIV2_ROUTER);
        guard = new TripwireGuard(
            ITapeoutProcessor(ORDERGUARD),
            new FeatureExtractor(),
            sim,
            WOKB,
            UNIV3_FACTORY,
            venues,
            ids,
            0.001 ether
        );
    }

    function launch(address by, bool blockSells, uint256 taxBps) internal returns (address t) {
        vm.startPrank(by);
        TrapToken tok = new TrapToken(blockSells, taxBps);
        t = address(tok);
        tok.setPair(IV2FactoryCreate(POTATO_FACTORY).createPair(t, WOKB));
        deal(WOKB, by, 1 ether);
        tok.approve(POTATO_ROUTER, type(uint256).max);
        IERC20(WOKB).approve(POTATO_ROUTER, type(uint256).max);
        IV2RouterLiq(POTATO_ROUTER).addLiquidity(t, WOKB, 1e21, 1 ether, 0, 0, by, block.timestamp);
        vm.stopPrank();
    }

    function show(string memory what, TripwireGuard.Report memory r) internal {
        emit log_string(what);
        emit log_named_uint("  model risky", r.modelRisky ? 1 : 0);
        emit log_named_uint("  model scam", r.modelScam ? 1 : 0);
        emit log_named_uint("  bought/sold", (r.trade.bought ? 10 : 0) + (r.trade.sold ? 1 : 0));
        emit log_named_uint("  sell tax bps", r.trade.sellTaxBps);
        emit log_named_uint("  marked", r.deployerMarked ? 1 : 0);
        emit log_named_uint("  RISKY", r.risky ? 1 : 0);
        emit log_named_uint("  SCAM", r.scam ? 1 : 0);
    }

    function test_honeypotIsScam() public {
        uint256 g = gasleft();
        TripwireGuard.Report memory r = guard.check(launch(scammer, true, 0));
        emit log_named_uint("check gas", g - gasleft());
        show("honeypot", r);
        assertTrue(r.trade.bought);
        assertFalse(r.trade.sold);
        assertTrue(r.scam);
    }

    function test_highSellTaxIsRisky() public {
        TripwireGuard.Report memory r = guard.check(launch(scammer, false, 3000));
        show("30% sell tax", r);
        assertTrue(r.trade.sold);
        assertTrue(r.risky);
    }

    function test_realTokenUSDT0() public {
        TripwireGuard.Report memory r = guard.check(USDT0);
        show("USDT0", r);
        assertFalse(r.noPool);
        assertTrue(r.trade.sold);
        assertFalse(r.scam);
    }

    function test_flaggedDeployerMarksTheirNextToken() public {
        address first = launch(scammer, true, 0);
        assertFalse(guard.isMarked(scammer));
        guard.flag(first);
        assertTrue(guard.isMarked(scammer));

        // A token that trades cleanly still comes back scam: same deployer.
        TripwireGuard.Report memory r = guard.check(launch(scammer, false, 0));
        show("scammer's second token", r);
        assertTrue(r.trade.sold);
        assertTrue(r.deployerMarked);
        assertTrue(r.scam);
    }

    function test_flagRefusesNonScam() public {
        vm.expectRevert(abi.encodeWithSelector(TripwireGuard.NotScam.selector, USDT0));
        guard.flag(USDT0);
    }

    function test_safeSwapBlocksHoneypot() public {
        address hp = launch(scammer, true, 0);
        deal(WOKB, user, 0.01 ether);
        vm.startPrank(user);
        IERC20(WOKB).approve(address(guard), 0.01 ether);
        vm.expectRevert(abi.encodeWithSelector(TripwireGuard.Blocked.selector, hp));
        guard.safeSwap(hp, 0.01 ether, 0);
        vm.stopPrank();
    }

    function test_safeSwapBuysSafeToken() public {
        deal(WOKB, user, 0.01 ether);
        vm.startPrank(user);
        IERC20(WOKB).approve(address(guard), 0.01 ether);
        guard.safeSwap(USDT0, 0.01 ether, 0);
        vm.stopPrank();
        assertGt(IERC20(USDT0).balanceOf(user), 0);
        assertEq(IERC20(WOKB).balanceOf(address(guard)), 0, "guard keeps nothing");
    }

    function test_onlyOwnerSetsDetector() public {
        vm.prank(user);
        vm.expectRevert(TripwireGuard.NotOwner.selector);
        guard.setDetector(1);
    }
}

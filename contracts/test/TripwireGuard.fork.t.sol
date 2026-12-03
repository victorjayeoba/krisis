// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, Vm} from "forge-std/Test.sol";
import {Circuits, IProcessor, ITransistors} from "../script/Circuits.sol";
import {FeatureExtractor} from "../src/FeatureExtractor.sol";
import {TradeSim, IERC20} from "../src/TradeSim.sol";
import {TripwireGuard, ITapeoutProcessor, ITapeSend, IContainerOpener} from "../src/TripwireGuard.sol";
import {ModelMarket} from "../src/ModelMarket.sol";
import {TrapToken} from "./TrapToken.sol";

interface IV2FactoryCreate {
    function createPair(address, address) external returns (address);
}

interface IV2RouterLiq {
    function addLiquidity(address, address, uint256, uint256, uint256, uint256, address, uint256)
        external
        returns (uint256, uint256, uint256);
}

interface IHubRead {
    function inboxCount(bytes32 to) external view returns (uint256);
}

interface IERC721Min {
    function transferFrom(address, address, uint256) external;
}

/// End to end on an X Layer fork: our own processor from the official factory, real circuits,
/// real DEX pools, the live TapeSend hub and container opener.
contract TripwireGuardForkTest is Test, Circuits {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;
    address constant UNIV2_FACTORY = 0xDf38F24fE153761634Be942F9d859f3DBA857E95;
    address constant UNIV2_ROUTER = 0x182a927119D56008d921126764bF884221b10f59;
    address constant UNIV3_FACTORY = 0x4B2ab38DBF28D31D467aA8993f6c2585981D6804;
    address constant OPENER = 0x536adD8F30f03b69f6fbF29d425A816A0dC50106;
    address constant BEM = 0x60e62Efa9405d6873C5deaBD4E6CC91c25363952;
    address constant HUB = 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee;

    address cpu;
    uint256[4] ids;
    TripwireGuard guard;
    ModelMarket market;
    address scammer = makeAddr("scammer");
    address user = makeAddr("user");
    address modeler = makeAddr("modeler");

    function onERC1155Received(address, address, uint256, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC1155Received.selector;
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC721Received.selector;
    }

    function setUp() public {
        vm.createSelectFork("xlayer");
        vm.deal(address(this), 10 ether);
        deal(BEM, address(this), 1e8);
        cpu = createProcessor("Tripwire", "TRIP", "Scam-token detector chipset", 100_000);
        uint256 bal = address(this).balance;
        ids = tapeoutAll(cpu);
        emit log_named_decimal_uint("own-processor tape-out cost (OKB)", bal - address(this).balance, 18);

        TradeSim sim = new TradeSim();
        deal(WOKB, address(sim), 0.01 ether);
        TripwireGuard.Venue[] memory venues = new TripwireGuard.Venue[](2);
        venues[0] = TripwireGuard.Venue(POTATO_FACTORY, POTATO_ROUTER);
        venues[1] = TripwireGuard.Venue(UNIV2_FACTORY, UNIV2_ROUTER);
        guard = new TripwireGuard(
            ITapeoutProcessor(cpu), new FeatureExtractor(), sim, WOKB, UNIV3_FACTORY, venues, ids, 0.001 ether
        );
        IERC721Min(cpu).transferFrom(address(this), address(guard), ids[3]);
        guard.openAlerts{value: 0.08 ether}(IContainerOpener(OPENER), ITapeSend(HUB));

        string memory j = vm.readFile("circuits/samples.json");
        uint256[] memory raw = vm.parseJsonUintArray(j, ".samples");
        uint32[] memory samples = new uint32[](raw.length);
        for (uint256 i; i < raw.length; i++) samples[i] = uint32(raw[i]);
        market = new ModelMarket(guard, samples);
        guard.setMarket(address(market));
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
        guard.flag(first, address(0), 0);
        assertTrue(guard.isMarked(scammer));

        TripwireGuard.Report memory r = guard.check(launch(scammer, false, 0));
        show("scammer's second token", r);
        assertTrue(r.trade.sold);
        assertTrue(r.deployerMarked);
        assertTrue(r.scam);
    }

    function test_provenCreatorCatchesRenouncedToken() public {
        uint256 n1 = vm.getNonce(scammer);
        address first = launch(scammer, true, 0);
        vm.prank(scammer);
        TrapToken(first).renounce();
        guard.flag(first, scammer, n1);
        assertTrue(guard.isMarked(scammer), "creator marked even though owner() is zero");

        uint256 n2 = vm.getNonce(scammer);
        address second = launch(scammer, false, 0);
        vm.prank(scammer);
        TrapToken(second).renounce();
        assertFalse(guard.check(second).deployerMarked, "owner() alone can't see it");
        TripwireGuard.Report memory r = guard.checkWithCreator(second, scammer, n2);
        show("renounced second token, proven creator", r);
        assertTrue(r.scam);
    }

    function test_wrongCreatorProofReverts() public {
        address t = launch(scammer, true, 0);
        vm.expectRevert(abi.encodeWithSelector(TripwireGuard.NotCreator.selector, t, user));
        guard.checkWithCreator(t, user, 0);
    }

    function test_flagPostsTapeSendAlert() public {
        address hp = launch(scammer, true, 0);
        bytes32 inbox = guard.alertInbox();
        assertTrue(inbox != bytes32(0));
        uint256 before = IHubRead(HUB).inboxCount(inbox);
        vm.recordLogs();
        guard.flag(hp, address(0), 0);
        assertEq(IHubRead(HUB).inboxCount(inbox), before + 1, "alert landed in the TapeSend inbox");
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 i; i < logs.length; i++) {
            if (logs[i].emitter == HUB) {
                (,, bytes memory payload) = abi.decode(logs[i].data, (uint256, uint256, bytes));
                emit log_string(string(payload));
            }
        }
    }

    function test_flagRefusesNonScam() public {
        vm.expectRevert(abi.encodeWithSelector(TripwireGuard.NotScam.selector, USDT0));
        guard.flag(USDT0, address(0), 0);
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

    function test_safeSwapBuysAndSplitsFee() public {
        vm.prank(address(market));
        guard.setDetector(ids[1], modeler);
        deal(WOKB, user, 1 ether);
        vm.startPrank(user);
        IERC20(WOKB).approve(address(guard), 1 ether);
        guard.safeSwap(USDT0, 1 ether, 0);
        vm.stopPrank();
        assertGt(IERC20(USDT0).balanceOf(user), 0);
        assertEq(IERC20(WOKB).balanceOf(address(guard)), 0, "guard keeps nothing");
        assertEq(IERC20(WOKB).balanceOf(modeler), 0.0005 ether, "author half of 0.1%");
        assertEq(IERC20(WOKB).balanceOf(address(this)), 0.0005 ether, "treasury half");
    }

    function test_onlyMarketSetsDetector() public {
        vm.expectRevert(TripwireGuard.NotMarket.selector);
        guard.setDetector(1, user);
        vm.expectRevert(TripwireGuard.MarketSet.selector);
        guard.setMarket(user);
    }

    function test_marketCrownsSeedModel() public {
        uint256 g = gasleft();
        _crownSeedModel();
        emit log_named_uint("benchmark gas, all samples", g - gasleft());
        emit log_named_uint("seed score", market.championScore());
        emit log_named_uint("max score", 2 * market.sampleCount());
        assertEq(market.championId(), ids[1]);
        assertEq(guard.detectorId(), ids[1]);
    }

    function test_marketRejectsWorseModel() public {
        _crownSeedModel();
        // A model that calls everything safe: two NAND(1,1) gates, both always 0.
        vm.deal(modeler, 1 ether);
        deal(BEM, modeler, 1e7);
        vm.startPrank(modeler);
        uint256 lazy = _tapeout(hex"0000000100000100000001000001", 21, 2, 2);
        market.submit(lazy);
        vm.stopPrank();
        for (uint256 i; i < market.sampleCount(); i += 50) market.benchmark(lazy, 50);
        (,, uint32 score, bool done) = market.entries(lazy);
        emit log_named_uint("always-safe score", score);
        assertTrue(done);
        assertEq(guard.detectorId(), ids[1], "champion kept");
    }

    function test_marketRejectsWrongShape() public {
        Spec[4] memory s = specs();
        uint256 id = _tapeout(s[3].nl, s[3].nIn, s[3].nOut, s[3].nands);
        vm.expectRevert(abi.encodeWithSelector(ModelMarket.BadShape.selector, 10, 2, 0));
        market.submit(id);
    }

    function _crownSeedModel() internal {
        market.submit(ids[1]);
        for (uint256 i; i < market.sampleCount(); i += 50) {
            uint256 g = gasleft();
            market.benchmark(ids[1], 50);
            if (i == 0) emit log_named_uint("benchmark gas per 50 samples", g - gasleft());
        }
    }

    /// @dev Mints `nands` transistors and tapes out a circuit owned by the current caller.
    function _tapeout(bytes memory nl, uint32 nIn, uint32 nOut, uint256 nands) internal returns (uint256 id) {
        ITransistors t = ITransistors(IProcessor(cpu).transistors());
        mintTransistors(t, 0, nands);
        vm.recordLogs();
        IProcessor(cpu).tapeout{value: IProcessor(cpu).TAPEOUT_FEE()}(nl, nIn, nOut);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 j; j < logs.length; j++) {
            if (logs[j].emitter == cpu && logs[j].topics[0] == TAPED_OUT) id = uint256(logs[j].topics[1]);
        }
    }
}

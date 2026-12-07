// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {Circuits, IProcessor, ICpuFactory} from "./Circuits.sol";
import {FeatureExtractor} from "../src/FeatureExtractor.sol";
import {TradeSim} from "../src/TradeSim.sol";
import {KrisisGuard, ITapeoutProcessor, ITapeSend, IContainerOpener} from "../src/KrisisGuard.sol";
import {ModelMarket} from "../src/ModelMarket.sol";

interface IWOKB {
    function deposit() external payable;
    function transfer(address, uint256) external returns (bool);
}

interface IERC20Bal {
    function balanceOf(address) external view returns (uint256);
}

interface IERC721Min {
    function transferFrom(address, address, uint256) external;
}

/// @notice Launches the Krisis processor, tapes out C1..C4, deploys the guard and model market,
///         opens TapeSend alerts and crowns the seed detector.
///
/// Dry run (default, spends nothing):
///   forge script script/Deploy.s.sol --rpc-url xlayer --sender <your address>
/// Real deploy (signs with a Foundry keystore, never a raw key):
///   MAX_OKB=200000000000000000 forge script script/Deploy.s.sol --rpc-url xlayer --account <keystore name> --broadcast --slow
contract Deploy is Script, Circuits {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;
    address constant UNIV2_FACTORY = 0xDf38F24fE153761634Be942F9d859f3DBA857E95;
    address constant UNIV2_ROUTER = 0x182a927119D56008d921126764bF884221b10f59;
    address constant UNIV3_FACTORY = 0x4B2ab38DBF28D31D467aA8993f6c2585981D6804;
    address constant OPENER = 0x536adD8F30f03b69f6fbF29d425A816A0dC50106;
    address constant HUB = 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee;

    uint256 constant SIM_FLOAT = 0.002 ether;
    uint256 constant SIM_AMOUNT = 0.0001 ether;
    uint256 constant BENCH_BATCH = 40;
    /// @dev 457 samples at ~3.2M gas each, 0.02 gwei, with headroom
    uint256 constant BENCH_GAS_OKB = 0.035 ether;
    /// @dev BEM: factory deployFee 0.1 + two transistor mints at 0.01
    uint256 constant BEM_NEEDED = 0.12e8;

    function run() external {
        require(block.chainid == 196, "X Layer mainnet only");
        uint256 openFee = containerOpenFee();
        uint256 cost = 4 * IProcessor(ORDERGUARD).TAPEOUT_FEE() + SIM_FLOAT + openFee + BENCH_GAS_OKB;
        uint256 cap = vm.envOr("MAX_OKB", uint256(0.2 ether));
        address bem = ICpuFactory(CPU_FACTORY).bem();
        console.log("OKB needed (tape-outs, float, container, benchmark gas):", cost);
        console.log("BEM needed (8 decimals):", BEM_NEEDED);
        console.log("spend cap (MAX_OKB):", cap);
        require(cost <= cap, "over MAX_OKB");
        require(msg.sender.balance >= cost, "OKB balance too low");
        require(IERC20Bal(bem).balanceOf(msg.sender) >= BEM_NEEDED, "BEM balance too low");

        vm.startBroadcast();
        address cpu = createProcessor("Krisis", "KRIS", "Scam-token detector chipset: model, latch, verdict", 100_000);
        uint256[4] memory ids = tapeoutAll(cpu);
        TradeSim sim = new TradeSim();
        IWOKB(WOKB).deposit{value: SIM_FLOAT}();
        IWOKB(WOKB).transfer(address(sim), SIM_FLOAT);
        KrisisGuard guard = _guard(cpu, sim, ids);
        IERC721Min(cpu).transferFrom(msg.sender, address(guard), ids[3]);
        guard.openAlerts{value: openFee}(IContainerOpener(OPENER), ITapeSend(HUB));
        ModelMarket market = new ModelMarket(guard, _samples());
        guard.setMarket(address(market));
        market.submit(ids[1]);
        for (uint256 i; i < market.sampleCount(); i += BENCH_BATCH) market.benchmark(ids[1], BENCH_BATCH);
        vm.stopBroadcast();

        require(market.championId() == ids[1], "seed detector not crowned");
        _write(cpu, ids, guard, market, sim);
    }

    /// @notice Finishes the seed benchmark if a deploy stopped partway, then writes the deployment file.
    ///   forge script script/Deploy.s.sol --sig "resume(address)" <market> --rpc-url xlayer --account <keystore name> --broadcast --slow
    function resume(ModelMarket market) external {
        uint256 id = market.submitted(0);
        (, uint32 next,, bool done) = market.entries(id);
        vm.startBroadcast();
        for (uint256 i = next; !done && i < market.sampleCount(); i += BENCH_BATCH) market.benchmark(id, BENCH_BATCH);
        vm.stopBroadcast();
        KrisisGuard guard = market.guard();
        require(market.championId() == id, "seed detector not crowned");
        _write(address(guard.cpu()), [guard.c1Id(), id, guard.c3Id(), guard.c4Id()], guard, market, guard.sim());
    }

    /// @dev open() has no fee getter; its FeeTooLow(sent, needed) revert carries the price. Probed on
    ///      a few existing OrderGuard circuits, since an already-open one reverts differently.
    function containerOpenFee() internal returns (uint256) {
        for (uint256 id = 25; id <= 35; id++) {
            (bool ok, bytes memory d) = OPENER.call(abi.encodeWithSignature("open(address,uint256)", ORDERGUARD, id));
            if (!ok && d.length == 68 && bytes4(d) == bytes4(keccak256("FeeTooLow(uint256,uint256)"))) {
                (, uint256 fee) = abi.decode(_tail(d), (uint256, uint256));
                return fee;
            }
        }
        revert("container fee probe failed");
    }

    function _tail(bytes memory d) private pure returns (bytes memory t) {
        t = new bytes(d.length - 4);
        for (uint256 i; i < t.length; i++) t[i] = d[i + 4];
    }

    function _guard(address cpu, TradeSim sim, uint256[4] memory ids) private returns (KrisisGuard) {
        KrisisGuard.Venue[] memory venues = new KrisisGuard.Venue[](2);
        venues[0] = KrisisGuard.Venue(POTATO_FACTORY, POTATO_ROUTER);
        venues[1] = KrisisGuard.Venue(UNIV2_FACTORY, UNIV2_ROUTER);
        return new KrisisGuard(
            ITapeoutProcessor(cpu), new FeatureExtractor(), sim, WOKB, UNIV3_FACTORY, venues, ids, SIM_AMOUNT
        );
    }

    function _samples() private view returns (uint32[] memory s) {
        uint256[] memory raw = vm.parseJsonUintArray(vm.readFile("circuits/samples.json"), ".samples");
        s = new uint32[](raw.length);
        for (uint256 i; i < raw.length; i++) s[i] = uint32(raw[i]);
    }

    function _write(address cpu, uint256[4] memory ids, KrisisGuard guard, ModelMarket market, TradeSim sim) private {
        string memory j = "deploy";
        vm.serializeAddress(j, "processor", cpu);
        vm.serializeUint(j, "c1", ids[0]);
        vm.serializeUint(j, "c2", ids[1]);
        vm.serializeUint(j, "c3", ids[2]);
        vm.serializeUint(j, "c4", ids[3]);
        vm.serializeAddress(j, "featureExtractor", address(guard.fx()));
        vm.serializeAddress(j, "tradeSim", address(sim));
        vm.serializeAddress(j, "market", address(market));
        vm.serializeBytes32(j, "alertInbox", guard.alertInbox());
        vm.serializeUint(j, "seedScore", market.championScore());
        vm.serializeUint(j, "block", block.number);
        string memory out = vm.serializeAddress(j, "guard", address(guard));
        vm.writeJson(out, vm.envOr("DEPLOY_FILE", string.concat("deployments/", vm.toString(block.chainid), ".json")));
        console.log("processor:", cpu);
        console.log("guard:", address(guard));
        console.log("market:", address(market));
        console.log("seed score:", market.championScore());
    }
}

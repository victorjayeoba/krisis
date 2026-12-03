// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {Circuits} from "./Circuits.sol";
import {FeatureExtractor} from "../src/FeatureExtractor.sol";
import {TradeSim} from "../src/TradeSim.sol";
import {TripwireGuard, ITapeoutProcessor} from "../src/TripwireGuard.sol";

interface IWOKB {
    function deposit() external payable;
    function transfer(address, uint256) external returns (bool);
}

/// @notice Tapes out C1..C4 on OrderGuard and deploys Tripwire on X Layer.
///
/// Dry run (default, spends nothing):
///   forge script script/Deploy.s.sol --rpc-url xlayer --sender <your address>
/// Real deploy (signs with a Foundry keystore, never a raw key):
///   MAX_OKB=0.25 forge script script/Deploy.s.sol --rpc-url xlayer --account <keystore name> --broadcast
contract Deploy is Script, Circuits {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;
    address constant UNIV2_FACTORY = 0xDf38F24fE153761634Be942F9d859f3DBA857E95;
    address constant UNIV2_ROUTER = 0x182a927119D56008d921126764bF884221b10f59;
    address constant UNIV3_FACTORY = 0x4B2ab38DBF28D31D467aA8993f6c2585981D6804;

    uint256 constant SIM_FLOAT = 0.002 ether;
    uint256 constant SIM_AMOUNT = 0.0001 ether;

    function run() external {
        require(block.chainid == 196, "X Layer mainnet only");
        uint256 cost = tapeoutCost(ORDERGUARD) + SIM_FLOAT;
        uint256 cap = vm.envOr("MAX_OKB", uint256(0.25 ether));
        console.log("OKB for transistors, tape-outs and sim float:", cost);
        console.log("spend cap (MAX_OKB):", cap);
        require(cost <= cap, "over MAX_OKB");
        require(msg.sender.balance >= cost, "sender balance too low");

        vm.startBroadcast();
        uint256[4] memory ids = tapeoutAll(ORDERGUARD);
        TradeSim sim = new TradeSim();
        IWOKB(WOKB).deposit{value: SIM_FLOAT}();
        IWOKB(WOKB).transfer(address(sim), SIM_FLOAT);
        TripwireGuard.Venue[] memory venues = new TripwireGuard.Venue[](2);
        venues[0] = TripwireGuard.Venue(POTATO_FACTORY, POTATO_ROUTER);
        venues[1] = TripwireGuard.Venue(UNIV2_FACTORY, UNIV2_ROUTER);
        FeatureExtractor fx = new FeatureExtractor();
        TripwireGuard guard =
            new TripwireGuard(ITapeoutProcessor(ORDERGUARD), fx, sim, WOKB, UNIV3_FACTORY, venues, ids, SIM_AMOUNT);
        vm.stopBroadcast();

        string memory j = "deploy";
        vm.serializeAddress(j, "processor", ORDERGUARD);
        vm.serializeUint(j, "c1", ids[0]);
        vm.serializeUint(j, "c2", ids[1]);
        vm.serializeUint(j, "c3", ids[2]);
        vm.serializeUint(j, "c4", ids[3]);
        vm.serializeAddress(j, "featureExtractor", address(fx));
        vm.serializeAddress(j, "tradeSim", address(sim));
        vm.serializeUint(j, "block", block.number);
        string memory out = vm.serializeAddress(j, "guard", address(guard));
        vm.writeJson(out, string.concat("deployments/", vm.toString(block.chainid), ".json"));
        console.log("guard:", address(guard));
        console.log("circuits c1..c4:", ids[0], ids[1], ids[2]);
        console.log("c4:", ids[3]);
    }
}

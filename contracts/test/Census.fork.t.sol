// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {FeatureExtractor} from "../src/FeatureExtractor.sol";
import {TradeSim, IERC20} from "../src/TradeSim.sol";

interface IV2Factory {
    function getPair(address, address) external view returns (address);
}

/// @notice Backtest: what the guard's inputs were at each token's launch, and what the token looks like
///         today. Prints one CSV row per token; census/verdict.py runs the circuits on them.
///         FOUNDRY_PROFILE=default forge test --mc Census -vv
contract CensusTest is Test {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;
    address constant UNIV2_FACTORY = 0xDf38F24fE153761634Be942F9d859f3DBA857E95;
    address constant UNIV2_ROUTER = 0x182a927119D56008d921126764bF884221b10f59;
    uint256 constant SIM_AMOUNT = 0.0001 ether;
    /// @dev Checked 20 blocks (~20 s) after the pair is created, so the first liquidity is in.
    uint256 constant DELAY = 20;

    FeatureExtractor fx;
    TradeSim sim;

    function test_census() public {
        string memory json = vm.readFile(vm.envOr("CENSUS_FILE", string("../census/pairs.json")));
        address[] memory tokens = abi.decode(vm.parseJson(json, ".pairs[*].token"), (address[]));
        uint256[] memory blocks = abi.decode(vm.parseJson(json, ".pairs[*].block"), (uint256[]));
        uint256 head = vm.parseJsonUint(json, ".head");

        vm.createSelectFork(vm.envOr("CENSUS_RPC", string("xlayer")), head);
        fx = new FeatureExtractor();
        sim = new TradeSim();
        vm.makePersistent(address(fx), address(sim));

        for (uint256 i; i < tokens.length; i++) {
            vm.rollFork(blocks[i] + DELAY);
            console.log(string.concat("THEN,", vm.toString(tokens[i]), ",", _row(tokens[i])));
        }
        vm.rollFork(head);
        for (uint256 i; i < tokens.length; i++) {
            console.log(string.concat("NOW,", vm.toString(tokens[i]), ",", _row(tokens[i])));
        }
    }

    /// @dev staticBits,codeSize,noPool,bought,sold,buyTaxBps,sellTaxBps,wokbInPool
    function _row(address token) private returns (string memory) {
        deal(WOKB, address(sim), 0.01 ether);
        (uint32 bits, uint32 size) = fx.staticFeatures(token);
        (address pair, address router) = _venue(token);
        TradeSim.Result memory t;
        if (pair != address(0)) t = sim.simulateV2(router, WOKB, token, SIM_AMOUNT);
        return string.concat(
            vm.toString(bits), ",", vm.toString(size), ",", pair == address(0) ? "1" : "0", ",",
            t.bought ? "1" : "0", ",", t.sold ? "1" : "0", ",", vm.toString(t.buyTaxBps), ",",
            vm.toString(t.sellTaxBps), ",", vm.toString(pair == address(0) ? 0 : IERC20(WOKB).balanceOf(pair))
        );
    }

    /// @dev Same order as the guard: first v2 pair with WOKB that holds the token.
    function _venue(address token) private view returns (address, address) {
        address p = IV2Factory(POTATO_FACTORY).getPair(token, WOKB);
        if (_holds(token, p)) return (p, POTATO_ROUTER);
        p = IV2Factory(UNIV2_FACTORY).getPair(token, WOKB);
        if (_holds(token, p)) return (p, UNIV2_ROUTER);
        return (address(0), address(0));
    }

    function _holds(address token, address pair) private view returns (bool) {
        if (pair == address(0)) return false;
        (bool ok, bytes memory r) = token.staticcall(abi.encodeCall(IERC20.balanceOf, (pair)));
        return ok && r.length >= 32 && abi.decode(r, (uint256)) > 0;
    }
}

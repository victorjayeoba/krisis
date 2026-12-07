// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {KrisisGuard} from "../src/KrisisGuard.sol";
import {IERC20} from "../src/TradeSim.sol";
import {TrapToken} from "../test/TrapToken.sol";

interface IWOKB {
    function deposit() external payable;
}

interface IV2FactoryCreate {
    function createPair(address, address) external returns (address);
}

interface IV2RouterLiq {
    function addLiquidity(address, address, uint256, uint256, uint256, uint256, address, uint256)
        external
        returns (uint256, uint256, uint256);
}

/// @notice Local fork only: launches demo tokens and runs them through the guard so the app has
///         decisions, flags and alerts to show.
///   DEPLOY_FILE=deployments/fork.json forge script script/Seed.s.sol --rpc-url http://127.0.0.1:8547 \
///     --unlocked --sender <addr> --broadcast
contract Seed is Script {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;

    KrisisGuard guard;

    function run() external {
        require(vm.envOr("FORK_DEMO", false), "set FORK_DEMO=true: this launches scam tokens");
        guard = KrisisGuard(vm.parseJsonAddress(vm.readFile(vm.envString("DEPLOY_FILE")), ".guard"));
        vm.startBroadcast();
        IWOKB(WOKB).deposit{value: 0.5 ether}();
        IERC20(WOKB).approve(POTATO_ROUTER, type(uint256).max);

        uint256 n = vm.getNonce(msg.sender);
        address hp1 = launch(true, 0);
        TrapToken(hp1).renounce();
        guard.flag(hp1, msg.sender, n);
        guard.check(launch(false, 3000));
        guard.check(launch(false, 0));
        address hp2 = launch(true, 0);
        guard.flag(hp2, address(0), 0);
        guard.check(USDT0);
        guard.check(WOKB);
        vm.stopBroadcast();
        console.log("honeypots flagged:", hp1, hp2);
    }

    function launch(bool blockSells, uint256 taxBps) internal returns (address t) {
        TrapToken tok = new TrapToken(blockSells, taxBps);
        t = address(tok);
        tok.setPair(IV2FactoryCreate(POTATO_FACTORY).createPair(t, WOKB));
        tok.approve(POTATO_ROUTER, type(uint256).max);
        IV2RouterLiq(POTATO_ROUTER).addLiquidity(t, WOKB, 1e21, 0.05 ether, 0, 0, msg.sender, block.timestamp + 1 hours);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {TradeSim, IERC20} from "../src/TradeSim.sol";

contract TradeSimForkTest is Test {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant POOL_WOKB_USDT0_500 = 0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082;

    TradeSim sim;

    function setUp() public {
        vm.createSelectFork("xlayer");
        sim = new TradeSim();
        deal(WOKB, address(sim), 0.01 ether);
    }

    function test_normalTokenSellsWithNoTax() public {
        uint256 wokbBefore = IERC20(WOKB).balanceOf(address(sim));
        uint256 gasBefore = gasleft();
        TradeSim.Result memory r = sim.simulate(POOL_WOKB_USDT0_500, WOKB, 0.001 ether);
        emit log_named_uint("simulate gas", gasBefore - gasleft());
        assertTrue(r.bought);
        assertTrue(r.sold);
        assertEq(r.buyTaxBps, 0);
        assertEq(r.sellTaxBps, 0);
        assertEq(
            IERC20(WOKB).balanceOf(address(sim)),
            wokbBefore,
            "simulation must not move funds"
        );
    }

    function test_runCannotBeCalledFromOutside() public {
        vm.expectRevert(TradeSim.Unauthorized.selector);
        sim.run(POOL_WOKB_USDT0_500, WOKB, 0.001 ether);
    }
}

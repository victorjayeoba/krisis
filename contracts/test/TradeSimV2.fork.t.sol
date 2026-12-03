// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {TradeSim, IERC20} from "../src/TradeSim.sol";

interface IV2Factory {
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

/// Sells to the pair revert unless sent by the owner; buys add a tax on sells (configurable).
contract TrapToken {
    string public name = "Trap";
    uint8 public decimals = 18;
    uint256 public totalSupply;
    address public owner = msg.sender;
    address public pair;
    bool public blockSells;
    uint256 public sellTaxBps;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    constructor(bool _blockSells, uint256 _sellTaxBps) {
        (blockSells, sellTaxBps) = (_blockSells, _sellTaxBps);
        balanceOf[msg.sender] = totalSupply = 1e24;
    }

    function setPair(address p) external {
        pair = p;
    }

    function approve(address s, uint256 a) external returns (bool) {
        allowance[msg.sender][s] = a;
        return true;
    }

    function transfer(address to, uint256 a) external returns (bool) {
        _move(msg.sender, to, a);
        return true;
    }

    function transferFrom(address f, address to, uint256 a) external returns (bool) {
        allowance[f][msg.sender] -= a;
        _move(f, to, a);
        return true;
    }

    function _move(address f, address to, uint256 a) private {
        uint256 tax;
        if (to == pair && f != owner) {
            require(!blockSells, "no");
            tax = (a * sellTaxBps) / 10_000;
        }
        balanceOf[f] -= a;
        balanceOf[to] += a - tax;
        balanceOf[owner] += tax;
    }
}

contract TradeSimV2ForkTest is Test {
    address constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant POTATO_FACTORY = 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF;
    address constant POTATO_ROUTER = 0x881fB2f98c13d521009464e7D1CBf16E1b394e8E;

    TradeSim sim;

    function setUp() public {
        vm.createSelectFork("xlayer");
        sim = new TradeSim();
        deal(WOKB, address(sim), 0.01 ether);
    }

    function launch(bool blockSells, uint256 taxBps) internal returns (address t) {
        TrapToken tok = new TrapToken(blockSells, taxBps);
        t = address(tok);
        tok.setPair(IV2Factory(POTATO_FACTORY).createPair(t, WOKB));
        deal(WOKB, address(this), 1 ether);
        tok.approve(POTATO_ROUTER, type(uint256).max);
        IERC20Approve(WOKB).approve(POTATO_ROUTER, type(uint256).max);
        IV2RouterLiq(POTATO_ROUTER).addLiquidity(
            t,
            WOKB,
            1e21,
            1 ether,
            0,
            0,
            address(this),
            block.timestamp
        );
    }

    function test_realPairSellsClean() public {
        TradeSim.Result memory r = sim.simulateV2(POTATO_ROUTER, WOKB, USDT0, 0.001 ether);
        assertTrue(r.bought);
        assertTrue(r.sold);
        assertLt(r.sellTaxBps, 100);
        assertEq(IERC20(WOKB).balanceOf(address(sim)), 0.01 ether, "no funds moved");
    }

    function test_honeypotCannotSell() public {
        TradeSim.Result memory r = sim.simulateV2(
            POTATO_ROUTER,
            WOKB,
            launch(true, 0),
            0.001 ether
        );
        assertTrue(r.bought);
        assertFalse(r.sold);
    }

    function test_sellTaxIsMeasured() public {
        TradeSim.Result memory r = sim.simulateV2(
            POTATO_ROUTER,
            WOKB,
            launch(false, 3000),
            0.001 ether
        );
        assertTrue(r.bought);
        assertTrue(r.sold);
        assertApproxEqAbs(r.sellTaxBps, 3000, 60);
    }
}

interface IERC20Approve {
    function approve(address, uint256) external returns (bool);
}

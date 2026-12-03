// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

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

    function renounce() external {
        owner = address(0);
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


// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {FeatureExtractor} from "./FeatureExtractor.sol";
import {TradeSim, IERC20, IV2Router} from "./TradeSim.sol";

interface ITapeoutProcessor {
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);
    function step(
        uint256 id,
        bytes calldata state,
        bytes calldata inputs
    ) external view returns (bytes memory newState, bytes memory outputs);
}

interface IV2Factory {
    function getPair(address, address) external view returns (address);
}

interface IV3Factory {
    function getPool(address, address, uint24) external view returns (address);
}

interface IV3Pool {
    function liquidity() external view returns (uint128);
}

/// @title TripwireGuard
/// @notice Decides whether a token is safe with four TapeOut circuits on X Layer:
///         C1 encodes raw numbers, C2 is the trained detector, C3 is the sticky deployer mark,
///         C4 combines them with hard trade rules. Solidity only gathers facts and acts on the answer.
contract TripwireGuard {
    struct Venue {
        address factory;
        address router;
    }

    struct Report {
        uint32 staticBits;
        uint32 codeSize;
        TradeSim.Result trade;
        bool noPool;
        bool modelRisky;
        bool modelScam;
        bool deployerMarked;
        bool risky;
        bool scam;
        address deployer;
        address router;
    }

    event Decision(
        address indexed token,
        uint256 detectorId,
        uint32 staticBits,
        uint32 codeSize,
        uint256 c1Out,
        bool risky,
        bool scam
    );
    event Flagged(address indexed token, address indexed deployer);
    event DetectorSet(uint256 detectorId);

    error Blocked(address token);
    error NotScam(address token);
    error NoV2Pool(address token);
    error NotOwner();
    error Reentrant();

    ITapeoutProcessor public immutable cpu;
    FeatureExtractor public immutable fx;
    TradeSim public immutable sim;
    address public immutable base;
    address public immutable v3Factory;
    uint256 public immutable c1Id;
    uint256 public immutable c3Id;
    uint256 public immutable c4Id;
    uint256 public immutable simAmount;

    address public owner;
    uint256 public detectorId;
    Venue[] public venues;
    mapping(address => bytes) public deployerState;
    bool private locked;

    constructor(
        ITapeoutProcessor cpu_,
        FeatureExtractor fx_,
        TradeSim sim_,
        address base_,
        address v3Factory_,
        Venue[] memory venues_,
        uint256[4] memory ids,
        uint256 simAmount_
    ) {
        (cpu, fx, sim, base, v3Factory, simAmount) = (cpu_, fx_, sim_, base_, v3Factory_, simAmount_);
        (c1Id, detectorId, c3Id, c4Id) = (ids[0], ids[1], ids[2], ids[3]);
        for (uint256 i; i < venues_.length; i++) venues.push(venues_[i]);
        owner = msg.sender;
    }

    /// @dev Upgrade path for a better detector circuit. shortcut: owner-set, move to ModelMarket.
    function setDetector(uint256 id) external {
        if (msg.sender != owner) revert NotOwner();
        detectorId = id;
        emit DetectorSet(id);
    }

    /// @notice Full verdict for a token. Not view (the trade simulation reverts internally), so
    ///         call it with eth_call to read for free.
    function check(address token) public returns (Report memory r) {
        (r.staticBits, r.codeSize) = fx.staticFeatures(token);
        r.deployer = fx.tokenOwner(token);
        (r.noPool, r.router, r.trade) = _simulate(token);

        uint256 c1 = _eval(c1Id, _c1Inputs(r), 44);
        uint256 c2 = _eval(detectorId, (uint256(r.staticBits) & 0x3ffff) | ((c1 & 7) << 18), 21);
        (r.modelRisky, r.modelScam) = (c2 & 1 == 1, c2 & 2 == 2);
        r.deployerMarked = r.deployer != address(0) && _marked(r.deployer);

        uint256 c4in = _bit(r.modelRisky, 0) |
            _bit(r.modelScam, 1) |
            _bit(r.deployerMarked, 2) |
            _bit(r.noPool, 3) |
            _bit(r.trade.bought, 4) |
            _bit(r.trade.sold, 5) |
            (((c1 >> 4) & 1) << 6) | // buyTax>=15%
            (((c1 >> 5) & 1) << 7) | // buyTax>=50%
            (((c1 >> 7) & 1) << 8) | // sellTax>=15%
            (((c1 >> 8) & 1) << 9); // sellTax>=50%
        uint256 v = _eval(c4Id, c4in, 10);
        (r.risky, r.scam) = (v & 1 == 1, v & 2 == 2);
        emit Decision(token, detectorId, r.staticBits, r.codeSize, c1, r.risky, r.scam);
    }

    /// @notice Marks a scam token's deployer in C3, so their next token starts as a scam.
    /// @dev Deployer = the token's owner(). shortcut: misses renounced deployers, use creation
    ///      tracing when available.
    function flag(address token) external {
        Report memory r = check(token);
        if (!r.scam) revert NotScam(token);
        if (r.deployer == address(0)) return;
        (bytes memory next, ) = cpu.step(c3Id, deployerState[r.deployer], hex"01");
        deployerState[r.deployer] = next;
        emit Flagged(token, r.deployer);
    }

    /// @notice Buys `token` with `amountIn` of the base token, unless the circuits call it a scam.
    function safeSwap(address token, uint256 amountIn, uint256 minOut) external {
        if (locked) revert Reentrant();
        locked = true;
        Report memory r = check(token);
        if (r.scam) revert Blocked(token);
        if (r.router == address(0)) revert NoV2Pool(token);
        require(IERC20(base).transferFrom(msg.sender, address(this), amountIn));
        IERC20(base).approve(r.router, amountIn);
        address[] memory path = new address[](2);
        (path[0], path[1]) = (base, token);
        IV2Router(r.router).swapExactTokensForTokensSupportingFeeOnTransferTokens(
            amountIn,
            minOut,
            path,
            msg.sender,
            block.timestamp
        );
        locked = false;
    }

    function isMarked(address deployer) external view returns (bool) {
        return _marked(deployer);
    }

    function venueCount() external view returns (uint256) {
        return venues.length;
    }

    function _marked(address deployer) private view returns (bool) {
        (, bytes memory out) = cpu.step(c3Id, deployerState[deployer], hex"00");
        return out.length > 0 && uint8(out[0]) & 1 == 1;
    }

    /// @dev First v2 pair with the base token, else the deepest common v3 fee tier.
    function _simulate(
        address token
    ) private returns (bool noPool, address router, TradeSim.Result memory t) {
        for (uint256 i; i < venues.length; i++) {
            address pair = IV2Factory(venues[i].factory).getPair(token, base);
            if (pair != address(0) && IERC20(token).balanceOf(pair) > 0) {
                router = venues[i].router;
                return (false, router, sim.simulateV2(router, base, token, simAmount));
            }
        }
        uint24[3] memory fees = [uint24(3000), 10000, 500];
        for (uint256 i; i < 3; i++) {
            address pool = IV3Factory(v3Factory).getPool(token, base, fees[i]);
            if (pool != address(0) && IV3Pool(pool).liquidity() > 0)
                return (false, address(0), sim.simulate(pool, base, simAmount));
        }
        noPool = true;
    }

    function _c1Inputs(Report memory r) private pure returns (uint256) {
        uint256 size = r.codeSize > 0xffff ? 0xffff : r.codeSize;
        uint256 buy = r.trade.buyTaxBps > 0x3fff ? 0x3fff : r.trade.buyTaxBps;
        uint256 sell = r.trade.sellTaxBps > 0x3fff ? 0x3fff : r.trade.sellTaxBps;
        return size | (buy << 16) | (sell << 30);
    }

    function _eval(uint256 id, uint256 bits, uint256 n) private view returns (uint256 out) {
        bytes memory res = cpu.eval(id, _pack(bits, n));
        for (uint256 i; i < res.length && i < 32; i++) out |= uint256(uint8(res[i])) << (8 * i);
    }

    /// @dev TAP-02 packing: bit i goes to bit (i % 8) of byte (i / 8).
    function _pack(uint256 bits, uint256 n) private pure returns (bytes memory b) {
        b = new bytes((n + 7) / 8);
        for (uint256 i; i < b.length; i++) b[i] = bytes1(uint8(bits >> (8 * i)));
    }

    function _bit(bool v, uint256 i) private pure returns (uint256) {
        return v ? 1 << i : 0;
    }
}

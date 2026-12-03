// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {FeatureExtractor} from "./FeatureExtractor.sol";
import {TradeSim, IERC20, IV2Router} from "./TradeSim.sol";

interface ITapeoutProcessor {
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);
    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs);
    function circuitInfo(uint256 id) external view returns (uint256 nIn, uint256 nOut, uint256 latches, uint256 gates);
    function ownerOf(uint256 id) external view returns (address);
}

interface ITapeSend {
    function send(address circuits, uint256 tokenId, bytes32 to, bytes32 ref, bytes calldata payload)
        external
        returns (uint256);
    function endpointOf(address container) external view returns (bytes32);
}

interface IContainerOpener {
    function open(address circuits, uint256 tokenId) external payable;
    function accountOf(address circuits, uint256 tokenId) external view returns (address);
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
        address owner;
        address creator;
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
    event Alerted(address indexed token, uint256 inboxIndex);
    event AlertFailed(address indexed token);
    event DetectorSet(uint256 detectorId, address author);
    event Swapped(address indexed user, address indexed token, uint256 amountIn, uint256 fee);

    error Blocked(address token);
    error NotScam(address token);
    error NoV2Pool(address token);
    error NotCreator(address token, address creator);
    error NotOwner();
    error NotMarket();
    error MarketSet();
    error NotHolder();
    error Reentrant();

    uint256 public constant FEE_BPS = 10;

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
    address public market;
    uint256 public detectorId;
    address public modelAuthor;
    ITapeSend public hub;
    bytes32 public alertInbox;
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

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @notice Hands detector upgrades to the model market for good. Callable once.
    function setMarket(address market_) external onlyOwner {
        if (market != address(0)) revert MarketSet();
        market = market_;
    }

    function setDetector(uint256 id, address author) external {
        if (msg.sender != market) revert NotMarket();
        (detectorId, modelAuthor) = (id, author);
        emit DetectorSet(id, author);
    }

    /// @notice Opens the C4 circuit's container and points scam alerts at its TapeSend inbox.
    ///         The guard must already hold the C4 circuit NFT.
    function openAlerts(IContainerOpener opener, ITapeSend hub_) external payable onlyOwner {
        if (cpu.ownerOf(c4Id) != address(this)) revert NotHolder();
        address container = opener.accountOf(address(cpu), c4Id);
        if (msg.value > 0) opener.open{value: msg.value}(address(cpu), c4Id);
        (hub, alertInbox) = (hub_, hub_.endpointOf(container));
    }

    /// @notice Full verdict for a token, deployer judged by its owner(). Not view (the trade
    ///         simulation reverts internally), so call it with eth_call to read for free.
    function check(address token) public returns (Report memory) {
        return _check(token, address(0));
    }

    /// @notice Same, plus a proven creator: `token` must be the CREATE address of `creator` at `nonce`.
    ///         Catches a marked scammer even after they renounce ownership.
    function checkWithCreator(address token, address creator, uint256 nonce) public returns (Report memory) {
        if (createAddress(creator, nonce) != token) revert NotCreator(token, creator);
        return _check(token, creator);
    }

    /// @notice Marks a scam token's deployer in C3, so their next token starts as a scam, and posts
    ///         an alert to the TapeSend inbox. Pass creator = 0 to fall back to owner().
    function flag(address token, address creator, uint256 nonce) external {
        Report memory r = creator == address(0) ? check(token) : checkWithCreator(token, creator, nonce);
        if (!r.scam) revert NotScam(token);
        _mark(r.creator);
        if (r.owner != r.creator) _mark(r.owner);
        emit Flagged(token, r.creator != address(0) ? r.creator : r.owner);
        _alert(token, r);
    }

    /// @notice Buys `token` with `amountIn` of the base token, unless the circuits call it a scam.
    ///         Takes FEE_BPS, split between the champion model's author and the treasury.
    function safeSwap(address token, uint256 amountIn, uint256 minOut) external {
        if (locked) revert Reentrant();
        locked = true;
        Report memory r = check(token);
        if (r.scam) revert Blocked(token);
        if (r.router == address(0)) revert NoV2Pool(token);
        require(IERC20(base).transferFrom(msg.sender, address(this), amountIn));
        uint256 fee = (amountIn * FEE_BPS) / 10_000;
        if (fee > 0) {
            uint256 half = modelAuthor == address(0) ? 0 : fee / 2;
            if (half > 0) require(IERC20(base).transfer(modelAuthor, half));
            require(IERC20(base).transfer(owner, fee - half));
        }
        IERC20(base).approve(r.router, amountIn - fee);
        address[] memory path = new address[](2);
        (path[0], path[1]) = (base, token);
        IV2Router(r.router)
            .swapExactTokensForTokensSupportingFeeOnTransferTokens(
                amountIn - fee, minOut, path, msg.sender, block.timestamp
            );
        emit Swapped(msg.sender, token, amountIn, fee);
        locked = false;
    }

    function isMarked(address deployer) external view returns (bool) {
        return _marked(deployer);
    }

    function venueCount() external view returns (uint256) {
        return venues.length;
    }

    /// @notice Address a CREATE from `deployer` at `nonce` lands on (RLP of [deployer, nonce]).
    function createAddress(address deployer, uint256 nonce) public pure returns (address) {
        bytes memory rlp;
        if (nonce == 0) rlp = abi.encodePacked(bytes2(0xd694), deployer, bytes1(0x80));
        else if (nonce < 0x80) rlp = abi.encodePacked(bytes2(0xd694), deployer, uint8(nonce));
        else if (nonce < 0x100) rlp = abi.encodePacked(bytes2(0xd794), deployer, bytes1(0x81), uint8(nonce));
        else if (nonce < 0x10000) rlp = abi.encodePacked(bytes2(0xd894), deployer, bytes1(0x82), uint16(nonce));
        else if (nonce < 0x1000000) rlp = abi.encodePacked(bytes2(0xd994), deployer, bytes1(0x83), uint24(nonce));
        else rlp = abi.encodePacked(bytes2(0xda94), deployer, bytes1(0x84), uint32(nonce));
        return address(uint160(uint256(keccak256(rlp))));
    }

    function _check(address token, address creator) private returns (Report memory r) {
        (r.staticBits, r.codeSize) = fx.staticFeatures(token);
        (r.owner, r.creator) = (fx.tokenOwner(token), creator);
        (r.noPool, r.router, r.trade) = _simulate(token);

        uint256 c1 = _eval(c1Id, _c1Inputs(r), 44);
        uint256 c2 = _eval(detectorId, (uint256(r.staticBits) & 0x3ffff) | ((c1 & 7) << 18), 21);
        (r.modelRisky, r.modelScam) = (c2 & 1 == 1, c2 & 2 == 2);
        r.deployerMarked = _marked(r.owner) || _marked(r.creator);

        uint256 c4in = _bit(r.modelRisky, 0) | _bit(r.modelScam, 1) | _bit(r.deployerMarked, 2) | _bit(r.noPool, 3)
            | _bit(r.trade.bought, 4) | _bit(r.trade.sold, 5) | (((c1 >> 4) & 1) << 6) // buyTax>=15%
            | (((c1 >> 5) & 1) << 7) // buyTax>=50%
            | (((c1 >> 7) & 1) << 8) // sellTax>=15%
            | (((c1 >> 8) & 1) << 9); // sellTax>=50%
        uint256 v = _eval(c4Id, c4in, 10);
        (r.risky, r.scam) = (v & 1 == 1, v & 2 == 2);
        emit Decision(token, detectorId, r.staticBits, r.codeSize, c1, r.risky, r.scam);
    }

    function _mark(address deployer) private {
        if (deployer == address(0) || _marked(deployer)) return;
        (bytes memory next,) = cpu.step(c3Id, deployerState[deployer], hex"01");
        deployerState[deployer] = next;
    }

    function _marked(address deployer) private view returns (bool) {
        if (deployer == address(0)) return false;
        (, bytes memory out) = cpu.step(c3Id, deployerState[deployer], hex"00");
        return out.length > 0 && uint8(out[0]) & 1 == 1;
    }

    /// @dev Public TapeSend message (TAP-10 v2): "TS" 0x02 0x00 then a JSON body. A failing hub
    ///      never blocks a flag.
    function _alert(address token, Report memory r) private {
        if (alertInbox == bytes32(0)) return;
        address who = r.creator != address(0) ? r.creator : r.owner;
        bytes memory payload = abi.encodePacked(
            hex"54530200",
            '{"v":1,"kind":"message","subject":"Tripwire: scam token ',
            _hex(token),
            '","body":"Token ',
            _hex(token),
            " was flagged as a scam on X Layer by the Tripwire chipset.\\nDeployer: ",
            _hex(who),
            "\\nBuy ok: ",
            r.trade.bought ? "yes" : "no",
            ", sell ok: ",
            r.trade.sold ? "yes" : "no",
            "\\nModel says scam: ",
            r.modelScam ? "yes" : "no",
            ", deployer already marked: ",
            r.deployerMarked ? "yes" : "no",
            '"}'
        );
        try hub.send(address(cpu), c4Id, alertInbox, bytes32(uint256(uint160(token))), payload) returns (uint256 i) {
            emit Alerted(token, i);
        } catch {
            emit AlertFailed(token);
        }
    }

    /// @dev First v2 pair with the base token, else the deepest common v3 fee tier.
    function _simulate(address token) private returns (bool noPool, address router, TradeSim.Result memory t) {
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
            if (pool != address(0) && IV3Pool(pool).liquidity() > 0) {
                return (false, address(0), sim.simulate(pool, base, simAmount));
            }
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

    function _hex(address a) private pure returns (string memory) {
        bytes memory s = new bytes(42);
        (s[0], s[1]) = ("0", "x");
        for (uint256 i; i < 20; i++) {
            uint8 b = uint8(uint160(a) >> (8 * (19 - i)));
            s[2 + 2 * i] = bytes("0123456789abcdef")[b >> 4];
            s[3 + 2 * i] = bytes("0123456789abcdef")[b & 15];
        }
        return string(s);
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC721Received.selector;
    }
}

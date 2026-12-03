// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Reads risk signals from a token's own bytecode and state. This is the only feature
///         code: training data is produced by calling it on forks, so the model never sees
///         features computed any other way.
/// @dev Bit layout is mirrored in packages/sdk/src/layout.ts. Change both together.
library FeatureBits {
    uint32 internal constant MINT = 1 << 0;
    uint32 internal constant BLACKLIST = 1 << 1;
    uint32 internal constant FEE = 1 << 2;
    uint32 internal constant TRADING = 1 << 3;
    uint32 internal constant LIMITS = 1 << 4;
    uint32 internal constant PAUSE = 1 << 5;
    uint32 internal constant EXCLUDE = 1 << 6;
    uint32 internal constant RENOUNCE = 1 << 7;
    uint32 internal constant OWNER = 1 << 8;
    uint32 internal constant REFLECTION = 1 << 9;
    uint32 internal constant DRAIN = 1 << 10;
    uint32 internal constant PERMIT = 1 << 11;
    uint32 internal constant DELEGATECALL = 1 << 12;
    uint32 internal constant SELFDESTRUCT = 1 << 13;
    uint32 internal constant ORIGIN = 1 << 14;
    uint32 internal constant CREATE = 1 << 15;
    uint32 internal constant CALLCODE = 1 << 16;
    uint32 internal constant OWNER_LIVE = 1 << 17;
}

contract FeatureExtractor {
    uint32 private constant MINT = FeatureBits.MINT;
    uint32 private constant BLACKLIST = FeatureBits.BLACKLIST;
    uint32 private constant FEE = FeatureBits.FEE;
    uint32 private constant TRADING = FeatureBits.TRADING;
    uint32 private constant LIMITS = FeatureBits.LIMITS;
    uint32 private constant PAUSE = FeatureBits.PAUSE;
    uint32 private constant EXCLUDE = FeatureBits.EXCLUDE;
    uint32 private constant RENOUNCE = FeatureBits.RENOUNCE;
    uint32 private constant OWNER = FeatureBits.OWNER;
    uint32 private constant REFLECTION = FeatureBits.REFLECTION;
    uint32 private constant DRAIN = FeatureBits.DRAIN;
    uint32 private constant PERMIT = FeatureBits.PERMIT;

    /// @return bits feature flags (FeatureBits)
    /// @return codeSize the token's runtime code size in bytes
    function staticFeatures(address token) public view returns (uint32 bits, uint32 codeSize) {
        bytes memory code = token.code;
        codeSize = uint32(code.length);
        uint256 n = code.length;
        uint256 i;
        while (i < n) {
            uint8 op = uint8(code[i]);
            if (op == 0x63 && i + 4 < n) {
                uint32 s;
                assembly {
                    s := shr(224, mload(add(add(code, 0x21), i)))
                }
                bits |= _category(s);
            } else if (op == 0xf4) {
                bits |= FeatureBits.DELEGATECALL;
            } else if (op == 0xff) {
                bits |= FeatureBits.SELFDESTRUCT;
            } else if (op == 0x32) {
                bits |= FeatureBits.ORIGIN;
            } else if (op == 0xf0 || op == 0xf5) {
                bits |= FeatureBits.CREATE;
            } else if (op == 0xf2) {
                bits |= FeatureBits.CALLCODE;
            }
            // skip PUSH data so it is never read as opcodes
            i += (op >= 0x60 && op <= 0x7f) ? op - 0x5e : 1;
        }
        if (bits & OWNER != 0 && _ownerLive(token)) bits |= FeatureBits.OWNER_LIVE;
    }

    /// @notice The token's owner via owner() or getOwner(), or zero if none or renounced.
    function tokenOwner(address token) public view returns (address o) {
        bool ok;
        (ok, o) = _readAddress(token, 0x8da5cb5b); // owner()
        if (!ok) (ok, o) = _readAddress(token, 0x893d20e8); // getOwner()
        if (!ok) o = address(0);
    }

    function _ownerLive(address token) private view returns (bool) {
        return tokenOwner(token) != address(0);
    }

    /// @dev Copies at most 32 bytes back, so a hostile token cannot return-bomb us.
    function _readAddress(address token, bytes4 sel) private view returns (bool ok, address a) {
        uint256 word;
        assembly {
            mstore(0, sel)
            ok := staticcall(30000, token, 0, 4, 0, 32)
            ok := and(ok, gt(returndatasize(), 31))
            word := mload(0)
        }
        a = address(uint160(word));
        ok = ok && word >> 160 == 0;
    }

    function _category(uint32 s) private pure returns (uint32) {
        if (s == 0x40c10f19) return MINT; // mint(address,uint256)
        if (s == 0xa0712d68) return MINT; // mint(uint256)
        if (s == 0x449a52f8) return MINT; // mintTo(address,uint256)
        if (s == 0xcc872b66) return MINT; // issue(uint256)
        if (s == 0xf9f92be4) return BLACKLIST; // blacklist(address)
        if (s == 0x44337ea1) return BLACKLIST; // addToBlacklist(address)
        if (s == 0x153b0d1e) return BLACKLIST; // setBlacklist(address,bool)
        if (s == 0x455a4396) return BLACKLIST; // blacklistAddress(address,bool)
        if (s == 0xd34628cc) return BLACKLIST; // addBots(address[])
        if (s == 0xb515566a) return BLACKLIST; // setBots(address[])
        if (s == 0x342aa8b5) return BLACKLIST; // setBot(address,bool)
        if (s == 0x273123b7) return BLACKLIST; // delBot(address)
        if (s == 0x3bbac579) return BLACKLIST; // isBot(address)
        if (s == 0xfe575a87) return BLACKLIST; // isBlacklisted(address)
        if (s == 0x005dd8ed) return BLACKLIST; // bulkBlacklist(address[],bool)
        if (s == 0xc4081a4c) return FEE; // setTaxFee(uint256)
        if (s == 0x69fe0e2d) return FEE; // setFee(uint256)
        if (s == 0x0b78f9c0) return FEE; // setFees(uint256,uint256)
        if (s == 0x0cc835a3) return FEE; // setBuyFee(uint256)
        if (s == 0x8b4cee08) return FEE; // setSellFee(uint256)
        if (s == 0xc647b20e) return FEE; // setTaxes(uint256,uint256)
        if (s == 0x6db79437) return FEE; // updateFees(uint256,uint256)
        if (s == 0x7ce3489b) return FEE; // setFeePercent(uint256)
        if (s == 0x061c82d0) return FEE; // setTaxFeePercent(uint256)
        if (s == 0x8ee88c53) return FEE; // setLiquidityFeePercent(uint256)
        if (s == 0x8095d564) return FEE; // updateBuyFees(uint256,uint256,uint256)
        if (s == 0xc17b5b8c) return FEE; // updateSellFees(uint256,uint256,uint256)
        if (s == 0xc49b9a80) return FEE; // setSwapAndLiquifyEnabled(bool)
        if (s == 0x8a8c523c) return TRADING; // enableTrading()
        if (s == 0xc9567bf9) return TRADING; // openTrading()
        if (s == 0xc2e5ec04) return TRADING; // setTradingEnabled(bool)
        if (s == 0x293230b8) return TRADING; // startTrading()
        if (s == 0x8f70ccf7) return TRADING; // setTrading(bool)
        if (s == 0xffb54a99) return TRADING; // tradingOpen()
        if (s == 0xec28438a) return LIMITS; // setMaxTxAmount(uint256)
        if (s == 0xd543dbeb) return LIMITS; // setMaxTxPercent(uint256)
        if (s == 0xea1644d5) return LIMITS; // setMaxWalletSize(uint256)
        if (s == 0x5d0044ca) return LIMITS; // setMaxWallet(uint256)
        if (s == 0x751039fc) return LIMITS; // removeLimits()
        if (s == 0x27a14fc2) return LIMITS; // setMaxWalletAmount(uint256)
        if (s == 0x203e727e) return LIMITS; // updateMaxTxnAmount(uint256)
        if (s == 0x8456cb59) return PAUSE; // pause()
        if (s == 0x3f4ba83a) return PAUSE; // unpause()
        if (s == 0x437823ec) return EXCLUDE; // excludeFromFee(address)
        if (s == 0xea2f0b37) return EXCLUDE; // includeInFee(address)
        if (s == 0xc0246668) return EXCLUDE; // excludeFromFees(address,bool)
        if (s == 0xaf9549e0) return EXCLUDE; // setExcludeFromFee(address,bool)
        if (s == 0x5342acb4) return EXCLUDE; // isExcludedFromFee(address)
        if (s == 0x7571336a) return EXCLUDE; // excludeFromMaxTransaction(address,bool)
        if (s == 0x715018a6) return RENOUNCE; // renounceOwnership()
        if (s == 0x8da5cb5b) return OWNER; // owner()
        if (s == 0x893d20e8) return OWNER; // getOwner()
        if (s == 0x2d838119) return REFLECTION; // tokenFromReflection(uint256)
        if (s == 0x4549b039) return REFLECTION; // reflectionFromToken(uint256,bool)
        if (s == 0x3bd5d173) return REFLECTION; // deliver(uint256)
        if (s == 0xc3c8cd80) return DRAIN; // manualswap()
        if (s == 0x6fc3eaec) return DRAIN; // manualsend()
        if (s == 0x3ccfd60b) return DRAIN; // withdraw()
        if (s == 0x1da1db5e) return DRAIN; // clearStuckBalance(uint256)
        if (s == 0x20800a00) return DRAIN; // rescueETH()
        if (s == 0xf5648a4f) return DRAIN; // withdrawStuckETH()
        if (s == 0xd505accf) return PERMIT; // permit(address,address,uint256,uint256,uint8,bytes32,bytes32)
        return 0;
    }
}

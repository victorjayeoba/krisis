// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {FeatureExtractor, FeatureBits} from "../src/FeatureExtractor.sol";

contract ScamLike {
    address public owner = msg.sender;
    mapping(address => bool) public isBot;
    uint256 public sellFee = 99;

    function mint(address, uint256) external {}
    function setBots(address[] calldata) external {}

    function setSellFee(uint256 f) external {
        sellFee = f;
    }

    function transfer(address, uint256) external view returns (bool) {
        return tx.origin == owner;
    }
}

contract Renounced {
    function owner() external pure returns (address) {
        return address(0);
    }
    function renounceOwnership() external {}
}

contract ReturnBomb {
    fallback() external {
        assembly {
            return(0, 1000000)
        }
    }
}

contract FeatureExtractorTest is Test {
    FeatureExtractor fx = new FeatureExtractor();

    function has(uint32 bits, uint32 flag) internal pure returns (bool) {
        return bits & flag != 0;
    }

    function test_scamLikeToken() public {
        (uint32 bits, uint32 size) = fx.staticFeatures(address(new ScamLike()));
        assertGt(size, 0);
        assertTrue(has(bits, FeatureBits.MINT), "mint");
        assertTrue(has(bits, FeatureBits.BLACKLIST), "bots");
        assertTrue(has(bits, FeatureBits.FEE), "fee");
        assertTrue(has(bits, FeatureBits.OWNER), "owner fn");
        assertTrue(has(bits, FeatureBits.OWNER_LIVE), "owner live");
        assertTrue(has(bits, FeatureBits.ORIGIN), "tx.origin");
        assertFalse(has(bits, FeatureBits.PAUSE), "pause");
    }

    function test_renouncedOwnerIsNotLive() public {
        (uint32 bits,) = fx.staticFeatures(address(new Renounced()));
        assertTrue(has(bits, FeatureBits.RENOUNCE));
        assertTrue(has(bits, FeatureBits.OWNER));
        assertFalse(has(bits, FeatureBits.OWNER_LIVE));
    }

    function test_returnBombIsCheap() public {
        address bomb = address(new ReturnBomb());
        uint256 g = gasleft();
        fx.staticFeatures(bomb);
        assertLt(g - gasleft(), 200_000);
    }

    function test_noCodeGivesZero() public view {
        (uint32 bits, uint32 size) = fx.staticFeatures(address(0xBEEF));
        assertEq(bits, 0);
        assertEq(size, 0);
    }

    function test_realTokensOnXLayer() public {
        vm.createSelectFork("xlayer");
        fx = new FeatureExtractor();
        address[2] memory tokens = [
            0x779Ded0c9e1022225f8E0630b35a9b54bE713736, // USDT0
            0xe538905cf8410324e03A5A23C1c177a474D59b2b // WOKB
        ];
        for (uint256 i; i < tokens.length; i++) {
            uint256 g = gasleft();
            (uint32 bits, uint32 size) = fx.staticFeatures(tokens[i]);
            emit log_named_address("token", tokens[i]);
            emit log_named_uint("  bits", bits);
            emit log_named_uint("  codeSize", size);
            emit log_named_uint("  gas", g - gasleft());
        }
    }
}

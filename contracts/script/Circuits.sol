// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CommonBase} from "forge-std/Base.sol";
import {Vm} from "forge-std/Vm.sol";

interface IProcessor {
    function TAPEOUT_FEE() external view returns (uint256);
    function transistors() external view returns (address);
    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256);
}

interface ITransistors {
    function mint(uint256 id, uint256 amount) external payable;
    function mintPrice() external view returns (uint256);
    function protocolFee() external view returns (uint256);
}

/// @notice Mints transistors and tapes out C1..C4 from contracts/circuits (built by
///         packages/circuits/scripts/build.ts). Shared by the deploy script and the tests.
abstract contract Circuits is CommonBase {
    address constant ORDERGUARD = 0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355;
    bytes32 constant TAPED_OUT = keccak256("TapedOut(uint256,address,uint32,uint32)");

    struct Spec {
        string name;
        bytes nl;
        uint32 nIn;
        uint32 nOut;
        uint256 nands;
        uint256 latches;
    }

    function specs() internal view returns (Spec[4] memory s) {
        string memory m = vm.readFile("circuits/manifest.json");
        string[4] memory names = ["c1", "c2", "c3", "c4"];
        for (uint256 i; i < 4; i++) {
            string memory k = string.concat(".", names[i]);
            s[i] = Spec({
                name: names[i],
                nl: vm.parseBytes(vm.readFile(string.concat("circuits/", names[i], ".hex"))),
                nIn: uint32(vm.parseJsonUint(m, string.concat(k, ".nIn"))),
                nOut: uint32(vm.parseJsonUint(m, string.concat(k, ".nOut"))),
                nands: vm.parseJsonUint(m, string.concat(k, ".nands")),
                latches: vm.parseJsonUint(m, string.concat(k, ".latches"))
            });
        }
    }

    /// @return total OKB needed to mint every transistor and tape out all four circuits
    function tapeoutCost(address cpu) internal view returns (uint256 total) {
        ITransistors t = ITransistors(IProcessor(cpu).transistors());
        Spec[4] memory s = specs();
        uint256 nands;
        uint256 latches;
        for (uint256 i; i < 4; i++) (nands, latches) = (nands + s[i].nands, latches + s[i].latches);
        total = nands * t.mintPrice() + t.protocolFee() + 4 * IProcessor(cpu).TAPEOUT_FEE();
        if (latches > 0) total += latches * t.mintPrice() + t.protocolFee();
    }

    /// @dev Caller (msg.sender of these calls) must hold enough OKB; ids read from TapedOut events.
    function tapeoutAll(address cpu) internal returns (uint256[4] memory ids) {
        ITransistors t = ITransistors(IProcessor(cpu).transistors());
        Spec[4] memory s = specs();
        uint256 nands;
        uint256 latches;
        for (uint256 i; i < 4; i++) (nands, latches) = (nands + s[i].nands, latches + s[i].latches);
        t.mint{value: nands * t.mintPrice() + t.protocolFee()}(0, nands);
        if (latches > 0) t.mint{value: latches * t.mintPrice() + t.protocolFee()}(1, latches);

        uint256 fee = IProcessor(cpu).TAPEOUT_FEE();
        for (uint256 i; i < 4; i++) {
            vm.recordLogs();
            IProcessor(cpu).tapeout{value: fee}(s[i].nl, s[i].nIn, s[i].nOut);
            Vm.Log[] memory logs = vm.getRecordedLogs();
            for (uint256 j; j < logs.length; j++)
                if (logs[j].emitter == cpu && logs[j].topics[0] == TAPED_OUT)
                    ids[i] = uint256(logs[j].topics[1]);
            require(ids[i] != 0, string.concat("no TapedOut for ", s[i].name));
        }
    }
}

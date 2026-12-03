// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CommonBase} from "forge-std/Base.sol";
import {Vm} from "forge-std/Vm.sol";

interface IProcessor {
    function TAPEOUT_FEE() external view returns (uint256);
    function transistors() external view returns (address);
    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256);
}

interface ICpuFactory {
    function createCPU(string calldata, string calldata, string calldata, uint256, uint256) external returns (address);
    function isCPU(address) external view returns (bool);
    function bem() external view returns (address);
    function deployFee() external view returns (uint256);
}

interface IERC20Approve {
    function approve(address, uint256) external returns (bool);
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
    address constant CPU_FACTORY = 0x1f09DAeFA827f02CBb40967cc91b259763760761;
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

    /// @notice Launches a processor from the official factory. mintPrice 0 keeps transistors at
    ///         the protocol fee only, so model-market entrants can tape out cheaply. The factory
    ///         charges deployFee() in BEM, so the caller must hold it.
    function createProcessor(string memory name, string memory symbol, string memory about, uint256 supply)
        internal
        returns (address cpu)
    {
        ICpuFactory f = ICpuFactory(CPU_FACTORY);
        IERC20Approve(f.bem()).approve(CPU_FACTORY, f.deployFee());
        vm.recordLogs();
        f.createCPU(name, symbol, about, supply, 0);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 j; j < logs.length; j++) {
            if (logs[j].emitter == CPU_FACTORY && logs[j].topics.length > 1) {
                cpu = address(uint160(uint256(logs[j].topics[1])));
            }
        }
        require(ICpuFactory(CPU_FACTORY).isCPU(cpu), "no processor created");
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

    /// @dev Factory-made processors (newer) take the transistor fee in BEM and mint is not payable;
    ///      OrderGuard-era ones take OKB.
    function mintTransistors(ITransistors t, uint256 id, uint256 amount) internal {
        (bool isBem, bytes memory b) = address(t).staticcall(abi.encodeWithSignature("BEM()"));
        if (isBem && b.length == 32) {
            IERC20Approve(abi.decode(b, (address))).approve(address(t), amount * t.mintPrice() + t.protocolFee());
            t.mint(id, amount);
        } else {
            t.mint{value: amount * t.mintPrice() + t.protocolFee()}(id, amount);
        }
    }

    /// @dev Caller (msg.sender of these calls) must hold enough OKB; ids read from TapedOut events.
    function tapeoutAll(address cpu) internal returns (uint256[4] memory ids) {
        ITransistors t = ITransistors(IProcessor(cpu).transistors());
        Spec[4] memory s = specs();
        uint256 nands;
        uint256 latches;
        for (uint256 i; i < 4; i++) (nands, latches) = (nands + s[i].nands, latches + s[i].latches);
        mintTransistors(t, 0, nands);
        if (latches > 0) mintTransistors(t, 1, latches);

        uint256 fee = IProcessor(cpu).TAPEOUT_FEE();
        for (uint256 i; i < 4; i++) {
            vm.recordLogs();
            IProcessor(cpu).tapeout{value: fee}(s[i].nl, s[i].nIn, s[i].nOut);
            Vm.Log[] memory logs = vm.getRecordedLogs();
            for (uint256 j; j < logs.length; j++) {
                if (logs[j].emitter == cpu && logs[j].topics[0] == TAPED_OUT) {
                    ids[i] = uint256(logs[j].topics[1]);
                }
            }
            require(ids[i] != 0, string.concat("no TapedOut for ", s[i].name));
        }
    }
}

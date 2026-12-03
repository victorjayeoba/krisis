// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {TripwireGuard, ITapeoutProcessor} from "./TripwireGuard.sol";

/// @title ModelMarket
/// @notice Anyone can replace Tripwire's detector with a better circuit. A candidate is scored
///         onchain against a public labelled test set by running it on the processor; if it beats
///         the champion it goes live in the guard, and its author earns half of every SafeSwap fee.
/// @dev shortcut: the test set is public and fixed, so a candidate can overfit it. Upgrade to
///      appending freshly flagged tokens as new samples once there is live flag history.
contract ModelMarket {
    struct Entry {
        address author;
        uint32 next;
        uint32 score;
        bool done;
    }

    event Submitted(uint256 indexed id, address indexed author);
    event Scored(uint256 indexed id, uint256 score, bool champion);

    error NotCircuitOwner();
    error BadShape(uint256 nIn, uint256 nOut, uint256 latches);
    error AlreadySubmitted();
    error Unknown();

    uint256 public constant IN_BITS = 21;

    TripwireGuard public immutable guard;
    ITapeoutProcessor public immutable cpu;
    /// @dev bits 0..20 detector inputs, bit 21 risky label, bit 22 scam label
    uint32[] public samples;
    uint256 public championId;
    uint256 public championScore;
    mapping(uint256 => Entry) public entries;
    uint256[] public submitted;

    constructor(TripwireGuard guard_, uint32[] memory samples_) {
        (guard, cpu, samples) = (guard_, guard_.cpu(), samples_);
    }

    function sampleCount() external view returns (uint256) {
        return samples.length;
    }

    function submissionCount() external view returns (uint256) {
        return submitted.length;
    }

    /// @notice Enter a detector circuit you own: 21 inputs, 2 outputs (risky, scam), no latches.
    function submit(uint256 id) external {
        if (cpu.ownerOf(id) != msg.sender) revert NotCircuitOwner();
        if (entries[id].author != address(0)) revert AlreadySubmitted();
        (uint256 nIn, uint256 nOut, uint256 latches,) = cpu.circuitInfo(id);
        if (nIn != IN_BITS || nOut != 2 || latches != 0) revert BadShape(nIn, nOut, latches);
        entries[id].author = msg.sender;
        submitted.push(id);
        emit Submitted(id, msg.sender);
    }

    /// @notice Runs the next `n` test samples through candidate `id`. Anyone can push it along;
    ///         the last batch crowns it if it beats the champion. Score is one point per correct
    ///         output bit, two per sample.
    function benchmark(uint256 id, uint256 n) external {
        Entry storage e = entries[id];
        if (e.author == address(0)) revert Unknown();
        uint256 end = e.next + n > samples.length ? samples.length : e.next + n;
        uint256 score = e.score;
        for (uint256 i = e.next; i < end; i++) {
            uint32 s = samples[i];
            bytes memory out = cpu.eval(id, abi.encodePacked(uint8(s), uint8(s >> 8), uint8((s >> 16) & 0x1f)));
            uint8 o = out.length > 0 ? uint8(out[0]) : 0;
            if ((o & 1) == ((s >> 21) & 1)) score++;
            if (((o >> 1) & 1) == ((s >> 22) & 1)) score++;
        }
        (e.next, e.score) = (uint32(end), uint32(score));
        if (end < samples.length || e.done) return;
        e.done = true;
        bool wins = score > championScore;
        if (wins) {
            (championId, championScore) = (id, score);
            guard.setDetector(id, e.author);
        }
        emit Scored(id, score, wins);
    }
}

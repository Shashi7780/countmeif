// SPDX-License-Identifier: MIT
// SPIKE ONLY. Throwaway code: no invitations, no deadline, one wallet may fill every seat.
pragma solidity 0.8.36;

interface IExecutor {
    function chargeFee(address user) external payable;
    function verifyAttestation(bytes32 h, address user, bytes calldata data, uint8 t) external returns (bytes32);
    function trivialEncrypt(uint256 pt, uint8 t) external returns (bytes32);
    function fheAdd(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheSub(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheLe(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheGe(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheCast(bytes32 a, uint8 t) external returns (bytes32);
    function fheIfThenElse(bytes32 c, bytes32 a, bytes32 b) external returns (bytes32);
}

interface IAcl {
    function accessPolicy(bytes32 h, address account, uint8 permission) external;
    function allowForDecryption(bytes32[] calldata hs) external;
}

interface IDecryption {
    function verifyPublicDecryptionEIP712KMSSignature(bytes32[] calldata hs, bytes calldata result, bytes calldata proof)
        external
        returns (bool);
}

contract HiddenCount {
    IExecutor constant EXEC = IExecutor(0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb);
    IAcl constant ACL = IAcl(0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5);
    IDecryption constant DEC = IDecryption(0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7);
    bytes1 constant SCALAR = 0x01;
    uint8 constant PERSISTENT = 0;

    enum Phase { Open, LevelPending, MembersPending, Done }

    uint8 public immutable T; // 1 = uint8, 4 = uint64
    Phase public phase;
    uint8[] public allowed;
    bytes32[] public counts; // counts[i]: hidden number of people whose number is allowed[i] or less
    bytes32[] public answers;
    mapping(uint256 seat => bytes32[]) marks; // what this seat added to each count, to take it out again
    bytes32 public levelHandle;
    bytes32[] public memberHandles;
    uint256 public level;
    bool[] public isMember;

    event Answered(uint256 seat, bool changed);
    event LevelMarked(bytes32 handle);
    event LevelOpened(uint256 level);
    event MembersOpened(uint256 count);

    error WrongChain();
    error WrongPhase();
    error BadProof();
    error BadValue();

    constructor(uint8 fheType, uint8[] memory allowed_) {
        if (block.chainid != 97) revert WrongChain();
        T = fheType;
        allowed = allowed_;
    }

    function seats() external view returns (uint256) { return answers.length; }

    /// seat == answers.length adds a person; a smaller seat replaces that person's answer.
    function answer(uint256 seat, bytes32 input, bytes calldata inputProof) external payable {
        if (phase != Phase.Open) revert WrongPhase();
        EXEC.chargeFee{value: msg.value}(msg.sender);
        bytes32 v = EXEC.verifyAttestation(input, msg.sender, inputProof, T);
        bool changed = seat < answers.length;
        uint256 n = allowed.length;
        for (uint256 i; i < n; ++i) {
            bytes32 one = EXEC.fheCast(EXEC.fheLe(v, bytes32(uint256(allowed[i])), SCALAR), T);
            bytes32 c;
            if (counts.length <= i) {
                c = one;
                counts.push(c);
            } else {
                c = changed ? EXEC.fheSub(counts[i], marks[seat][i], 0x00) : counts[i];
                c = EXEC.fheAdd(c, one, 0x00);
                counts[i] = c;
            }
            _keep(c);
            _keep(one);
            if (changed) marks[seat][i] = one;
            else marks[seat].push(one);
        }
        _keep(v);
        if (changed) answers[seat] = v;
        else { require(seat == answers.length); answers.push(v); }
        emit Answered(seat, changed);
    }

    function closeLevel() external payable {
        if (phase != Phase.Open) revert WrongPhase();
        phase = Phase.LevelPending;
        EXEC.chargeFee{value: msg.value}(msg.sender);
        bytes32 lv = EXEC.trivialEncrypt(0, T);
        for (uint256 i; i < allowed.length; ++i) {
            bytes32 b = EXEC.trivialEncrypt(allowed[i], T);
            lv = EXEC.fheIfThenElse(EXEC.fheGe(counts[i], bytes32(uint256(allowed[i])), SCALAR), b, lv);
        }
        _keep(lv);
        levelHandle = lv;
        bytes32[] memory hs = new bytes32[](1);
        hs[0] = lv;
        ACL.allowForDecryption(hs);
        emit LevelMarked(lv);
    }

    /// If the level is above 0, also marks one yes/no per person as openable.
    function openLevel(bytes calldata result, bytes calldata proof) external payable {
        if (phase != Phase.LevelPending) revert WrongPhase();
        bytes32[] memory hs = new bytes32[](1);
        hs[0] = levelHandle;
        if (!DEC.verifyPublicDecryptionEIP712KMSSignature(hs, result, proof)) revert BadProof();
        uint256 lv = abi.decode(result, (uint256));
        bool ok = lv == 0;
        for (uint256 i; i < allowed.length; ++i) if (allowed[i] == lv) ok = true;
        if (!ok) revert BadValue();
        level = lv;
        emit LevelOpened(lv);
        if (lv == 0) { phase = Phase.Done; return; }
        phase = Phase.MembersPending;
        EXEC.chargeFee{value: msg.value}(msg.sender);
        uint256 n = answers.length;
        bytes32[] memory ms = new bytes32[](n);
        for (uint256 i; i < n; ++i) {
            ms[i] = EXEC.fheLe(answers[i], bytes32(lv), SCALAR);
            _keep(ms[i]);
        }
        memberHandles = ms;
        ACL.allowForDecryption(ms);
    }

    function openMembers(bytes calldata result, bytes calldata proof) external {
        if (phase != Phase.MembersPending) revert WrongPhase();
        phase = Phase.Done;
        if (!DEC.verifyPublicDecryptionEIP712KMSSignature(memberHandles, result, proof)) revert BadProof();
        uint256 n = answers.length;
        if (result.length != n * 32) revert BadValue();
        uint256 count;
        for (uint256 i; i < n; ++i) {
            uint256 w = uint256(bytes32(result[i * 32:i * 32 + 32]));
            if (w > 1) revert BadValue();
            isMember.push(w == 1);
            count += w;
        }
        if (count < level) revert BadValue();
        emit MembersOpened(count);
    }

    function _keep(bytes32 h) private { ACL.accessPolicy(h, address(this), PERSISTENT); }
}

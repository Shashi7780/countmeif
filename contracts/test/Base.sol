// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Circle} from "../src/Circle.sol";
import {AccountProofs} from "../src/AccountProofs.sol";
import {MockAccess, MockExecutor, MockDecryption} from "./MockPrimus.sol";

interface Vm {
    function etch(address, bytes calldata) external;
    function warp(uint256) external;
    function chainId(uint256) external;
    function deal(address, uint256) external;
    function prank(address, address) external;
    function addr(uint256) external pure returns (address);
    function sign(uint256, bytes32) external pure returns (uint8, bytes32, bytes32);
    function toString(uint256) external pure returns (string memory);
    function expectRevert(bytes4) external;
    function expectRevert(bytes calldata) external;
    function expectRevert() external;
}

/// Shared set-up. No outside test library, so there is nothing extra to trust or pin.
abstract contract Base {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    MockAccess constant ACC = MockAccess(0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5);
    MockExecutor constant EXE = MockExecutor(0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb);
    MockDecryption constant DEC = MockDecryption(0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7);
    uint256 constant SIGNER_KEY = 0xA11CE;
    uint256 constant T0 = 1_798_310_000; // 26 December 2026
    string constant GIST = "f709f3f32bfabccb17278f28734643dd";
    string constant MADE = "2026-12-26T18:37:49Z";
    uint8 constant NO = 255;
    Circle circle;
    uint256 salt;

    function setUp() public virtual {
        vm.warp(T0);
        vm.chainId(97);
        vm.etch(address(ACC), address(new MockAccess()).code);
        vm.etch(address(EXE), address(new MockExecutor()).code);
        vm.etch(address(DEC), address(new MockDecryption()).code);
        ACC.nextTx();
        EXE.setPrices();
        circle = new Circle(vm.addr(SIGNER_KEY));
    }

    // ---- words for the tests ----

    function wallet(uint256 person) internal pure returns (address) { return address(uint160(0xBEEF0000 + person)); }
    function account(uint256 person) internal pure returns (uint256) { return 99_000_000 + person; }

    function act(address who) internal {
        ACC.nextTx();
        vm.deal(who, 10 ether);
        vm.prank(who, who);
    }

    function people(uint256 n) internal pure returns (uint256[] memory ids) {
        ids = new uint256[](n);
        for (uint256 i; i < n; ++i) ids[i] = account(i);
    }

    function nums(uint256 a, uint256 b, uint256 c, uint256 d) internal pure returns (uint8[] memory r) {
        r = new uint8[](4);
        (r[0], r[1], r[2], r[3]) = (uint8(a), uint8(b), uint8(c), uint8(d));
    }

    function open(uint256 n, uint8[] memory allowed) internal returns (uint256) {
        return circle.create("We will move this project to a new home on 1 March.", people(n), allowed, uint64(block.timestamp + 1 days));
    }

    function hexAddress(address a) internal pure returns (string memory) {
        bytes memory d = "0123456789abcdef";
        bytes memory o = new bytes(42);
        (o[0], o[1]) = ("0", "x");
        for (uint256 i; i < 40; ++i) o[2 + i] = d[(uint160(a) >> (4 * (39 - i))) & 15];
        return string(o);
    }

    /// Everything in a proof, written out separately from the contract, so each part can be changed on its own.
    struct P {
        address recipient; string url; string method; string body; string owner; string author; string committed; string created;
        string text; string fields; string conditions; string extra; uint64 ts; uint256 key;
    }

    function good(uint256 id, uint256 person) internal view returns (P memory p) {
        p.recipient = wallet(person);
        p.url = string.concat("https://api.github.com/gists/", GIST);
        p.method = "GET";
        p.owner = vm.toString(account(person));
        p.author = p.owner;
        (p.committed, p.created) = (MADE, MADE);
        p.text = string.concat("countmeif:97:", hexAddress(address(circle)), ":", vm.toString(id), ":", hexAddress(p.recipient));
        p.fields = "account$.owner.idauthor$.history[0].user.idcommitted$.history[0].committed_atcreated$.created_attext$.description";
        p.conditions = '[{"op":"REVEAL_STRING","field":"$.owner.id","reveal_id":"account"},{"op":"REVEAL_STRING","field":"$.history[0].user.id","reveal_id":"author"},{"op":"REVEAL_STRING","field":"$.history[0].committed_at","reveal_id":"committed"},{"op":"REVEAL_STRING","field":"$.created_at","reveal_id":"created"},{"op":"REVEAL_STRING","field":"$.description","reveal_id":"text"}]';
        p.extra = '{"algorithmType":"proxytls"}';
        p.ts = uint64(block.timestamp * 1000 + 371);
        p.key = SIGNER_KEY;
    }

    function dataOf(P memory p) internal pure returns (string memory) {
        return string.concat(
            string.concat('{"account":"', p.owner, '","author":"', p.author, '","committed":"', p.committed),
            string.concat('","created":"', p.created, '","text":"', p.text, '"}')
        );
    }

    function sign(P memory p, string memory data) internal pure returns (bytes memory) {
        bytes32 h = keccak256(abi.encodePacked(p.recipient, keccak256(abi.encodePacked(p.url, p.method, p.body)),
            keccak256(bytes(p.fields)), data, p.conditions, p.ts, p.extra));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(p.key, h);
        return abi.encodePacked(r, s, v);
    }

    function claim(uint256 person, P memory p) internal pure returns (AccountProofs.GistProof memory) {
        return AccountProofs.GistProof(account(person), GIST, p.created, p.ts, sign(p, dataOf(p)));
    }

    function join(uint256 id, uint256 person) internal {
        AccountProofs.GistProof memory g = claim(person, good(id, person));
        act(wallet(person));
        circle.join(id, g);
    }

    function answer(uint256 id, uint256 person, uint8 number) internal {
        address w = wallet(person);
        uint256 fee = circle.answerFee(id, w);
        (bytes32 h, bytes memory data) = EXE.encrypt(number, w, address(circle), ++salt);
        act(w);
        circle.answer{value: fee}(id, h, data);
        require(EXE.credit() == 0, "answerFee was not exact");
    }

    function phase(uint256 id) internal view returns (Circle.Phase p) { (,,,,, p,,) = circle.getCircle(id); }
    function level(uint256 id) internal view returns (uint8 l) { (,,,,,, l,) = circle.getCircle(id); }
    function seats(uint256 id) internal view returns (Circle.Seat[] memory s) { (,,,,,,, s) = circle.getCircle(id); }
    function deadline(uint256 id) internal view returns (uint64 d) { (,, d,,,,,) = circle.getCircle(id); }

    function levelHandles(uint256 id) internal view returns (bytes32[] memory hs) {
        hs = new bytes32[](1);
        (hs[0],,,) = circle.getHandles(id);
    }

    function memberHandles(uint256 id) internal view returns (bytes32[] memory hs) { (, hs,,) = circle.getHandles(id); }

    function count(uint256 id) internal {
        if (block.timestamp < deadline(id)) vm.warp(deadline(id));
        uint256 fee = circle.countFee(id);
        act(address(0xCAFE));
        circle.count{value: fee}(id);
        if (fee != 0) require(EXE.credit() == 0, "countFee was not exact");
    }

    function openLevel(uint256 id) internal {
        (bytes memory r, bytes memory p) = DEC.decrypt(levelHandles(id));
        uint256 fee = abi.decode(r, (uint256)) == 0 ? 0 : circle.membersFee(id);
        act(address(0xCAFE));
        circle.openLevel{value: fee}(id, r, p);
        if (fee != 0) require(EXE.credit() == 0, "membersFee was not exact");
    }

    function openMembers(uint256 id) internal {
        (bytes memory r, bytes memory p) = DEC.decrypt(memberHandles(id));
        act(address(0xCAFE));
        circle.openMembers(id, r, p);
    }

    function finish(uint256 id) internal {
        count(id);
        if (phase(id) == Circle.Phase.LevelPending) openLevel(id);
        if (phase(id) == Circle.Phase.MembersPending) openMembers(id);
    }

    /// The slow, obvious method: start with everyone who said yes, remove anyone whose condition is not met, repeat.
    function slowGroup(uint256[] memory answers) internal pure returns (bool[] memory inGroup, uint256 size) {
        inGroup = new bool[](answers.length);
        for (uint256 i; i < answers.length; ++i) if (answers[i] != NO) { inGroup[i] = true; ++size; }
        for (bool again = true; again;) {
            again = false;
            uint256 now_ = size;
            for (uint256 i; i < answers.length; ++i) {
                if (inGroup[i] && answers[i] > now_) { inGroup[i] = false; --size; again = true; }
            }
        }
    }

    function eq(uint256 a, uint256 b, string memory what) internal pure {
        require(a == b, string.concat(what, ": got ", vm.toString(a), ", wanted ", vm.toString(b)));
    }
}

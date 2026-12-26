// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Base} from "./Base.sol";
import {Circle} from "../src/Circle.sol";
import {HiddenNumbers} from "../src/HiddenNumbers.sol";
import {MockAccess, MockExecutor, MockDecryption} from "./MockPrimus.sol";

contract CircleTest is Base {
    uint256 id;
    uint8[10] example = [3, 5, 5, 5, 8, 8, 8, 8, 10, NO];

    function setUp() public override {
        super.setUp();
        id = open(10, nums(3, 5, 8, 10));
    }

    function say(uint8[10] memory a) internal {
        for (uint256 i; i < 10; ++i) { join(id, i); answer(id, i, a[i]); }
    }

    function members() internal view returns (uint256 n) {
        Circle.Seat[] memory s = seats(id);
        for (uint256 i; i < s.length; ++i) if (s[i].isMember) ++n;
    }

    function notEnough() internal view {
        require(phase(id) == Circle.Phase.NotEnough, "should be not enough");
        eq(level(id), 0, "level");
        eq(members(), 0, "members");
        eq(memberHandles(id).length, 0, "member handles");
    }

    // ---- results ----

    function test_worked_example() public {
        say(example);
        finish(id);
        require(phase(id) == Circle.Phase.Formed);
        eq(level(id), 8, "level");
        eq(members(), 8, "members");
        require(!seats(id)[8].isMember && !seats(id)[9].isMember);
    }

    function test_worked_example_one_eight_changes_to_no() public {
        say(example);
        answer(id, 6, NO);
        finish(id);
        notEnough();
        eq(ACC.openedCount(), 1, "only the level was opened");
    }

    function test_everyone_says_no() public { say([NO, NO, NO, NO, NO, NO, NO, NO, NO, NO]); finish(id); notEnough(); }
    function test_exactly_enough() public { say([3, 3, 3, NO, NO, NO, NO, NO, NO, NO]); finish(id); eq(members(), 3, "members"); }
    function test_one_short() public { say([3, 3, NO, NO, NO, NO, NO, NO, NO, NO]); finish(id); notEnough(); }

    /// Random answers rarely land exactly on the edge in a big circle, so try the edge at every size.
    function edge(uint256 from, uint256 to) internal {
        for (uint256 b = from; b <= to; ++b) {
            for (uint256 short; short < 2; ++short) {
                uint8[] memory n = new uint8[](b == 30 ? 1 : 2);
                (n[0], n[n.length - 1]) = (uint8(b), 30);
                id = open(30, n);
                for (uint256 i; i < b; ++i) { join(id, i); answer(id, i, i < b - short ? uint8(b) : NO); }
                finish(id);
                if (short == 1) notEnough();
                else eq(members(), b, "members");
            }
        }
    }

    function test_edge_2_to_12() public { edge(2, 12); }
    function test_edge_13_to_18() public { edge(13, 18); }
    function test_edge_19_to_23() public { edge(19, 23); }
    function test_edge_24_to_27() public { edge(24, 27); }
    function test_edge_28_to_30() public { edge(28, 30); }

    function test_level_is_not_the_group_size() public {
        say([3, 3, 3, 3, NO, NO, NO, NO, NO, NO]);
        finish(id);
        eq(level(id), 3, "level");
        eq(members(), 4, "members");
    }

    function test_changed_answers_only_last_counts() public {
        say([3, 3, 3, NO, NO, NO, NO, NO, NO, NO]);
        answer(id, 0, NO);
        answer(id, 0, 3);
        answer(id, 1, NO);
        answer(id, 1, 10);
        answer(id, 1, 5);
        finish(id);
        notEnough();
        (,, bytes32[] memory c,) = circle.getHandles(id);
        eq(EXE.valueOf(c[0]), 2, "count at 3");
        eq(EXE.valueOf(c[1]), 3, "count at 5");
        eq(EXE.valueOf(c[3]), 3, "count at 10");
    }

    /// 4 counts as 5, 1 counts as 3, and 200 counts as "no".
    function test_numbers_not_on_the_list() public {
        say([1, 4, 4, 4, 4, NO, NO, NO, NO, 200]);
        finish(id);
        eq(level(id), 5, "level");
        eq(members(), 5, "members");
        require(!seats(id)[9].isMember);
    }

    function test_unlisted_number_is_never_counted_below_itself() public {
        say([3, 4, 4, NO, NO, NO, NO, NO, NO, NO]);
        finish(id);
        notEnough();
    }

    function test_nobody_answered() public { finish(id); notEnough(); eq(ACC.openedCount(), 0, "opened"); }

    function test_fewer_answers_than_the_lowest_number_costs_nothing() public {
        join(id, 0); answer(id, 0, 3);
        join(id, 1); answer(id, 1, 3);
        eq(circle.countFee(id), 0, "fee");
        finish(id);
        notEnough();
        eq(ACC.openedCount(), 0, "opened");
    }

    function test_thirty_people_six_numbers() public {
        uint8[] memory n = new uint8[](6);
        (n[0], n[1], n[2], n[3], n[4], n[5]) = (2, 5, 8, 12, 20, 30);
        id = open(30, n);
        for (uint256 i; i < 30; ++i) { join(id, i); answer(id, i, i < 20 ? 20 : NO); }
        finish(id);
        eq(level(id), 20, "level");
        eq(members(), 20, "members");
    }

    /// Up to 30 people, up to 6 numbers, any answer from 0 to 255, and some changed answers.
    function testFuzz_same_group_as_the_slow_method(uint256 seed, uint256 size_) public {
        uint256 n = 2 + size_ % 29;
        uint8[] memory allowed = _numbers(seed, n);
        id = open(n, allowed);
        uint256[] memory meant = new uint256[](n);
        for (uint256 i; i < n; ++i) {
            uint256 r = uint256(keccak256(abi.encode(seed, i)));
            uint8 said = r % 6 == 0 ? NO : r % 6 == 1 ? uint8(r >> 40) : allowed[(r >> 16) % allowed.length];
            join(id, i);
            if (r % 7 == 0) answer(id, i, uint8(r >> 48));
            answer(id, i, said);
            meant[i] = NO; // a number off the list means the next listed one up, or no
            for (uint256 k = allowed.length; k > 0; --k) if (said <= allowed[k - 1]) meant[i] = allowed[k - 1];
        }
        finish(id);
        (bool[] memory want, uint256 size) = slowGroup(meant);
        eq(members(), size, "group size");
        require((size == 0) == (phase(id) == Circle.Phase.NotEnough));
        for (uint256 i; i < n; ++i) require(seats(id)[i].isMember == want[i], "different group");
    }

    /// Rising numbers from 2 up, ending at n.
    function _numbers(uint256 seed, uint256 n) internal pure returns (uint8[] memory out) {
        uint8[] memory all = new uint8[](6);
        uint256 k;
        for (uint256 v = 2; v < n && k < 5; ++v) {
            if (uint256(keccak256(abi.encode(seed, "n", v))) % n < 6) all[k++] = uint8(v);
        }
        all[k++] = uint8(n);
        out = new uint8[](k);
        for (uint256 i; i < k; ++i) out[i] = all[i];
    }

    // ---- who may do what, and when ----

    function test_answer_without_proof() public {
        (bytes32 h, bytes memory d) = EXE.encrypt(3, wallet(0), address(circle), 1);
        act(wallet(0));
        vm.expectRevert(Circle.AccountNotProven.selector);
        circle.answer{value: 1 ether}(id, h, d);
    }

    function test_answer_after_deadline() public {
        join(id, 0);
        vm.warp(deadline(id));
        (bytes32 h, bytes memory d) = EXE.encrypt(3, wallet(0), address(circle), 1);
        act(wallet(0));
        vm.expectRevert(Circle.DeadlinePassed.selector);
        circle.answer{value: 1 ether}(id, h, d);
    }

    function test_answer_last_second() public { join(id, 0); vm.warp(deadline(id) - 1); answer(id, 0, 3); }

    function test_copying_someones_hidden_answer() public {
        join(id, 0); join(id, 1);
        (bytes32 h, bytes memory d) = EXE.encrypt(3, wallet(0), address(circle), 1);
        act(wallet(0));
        circle.answer{value: 1 ether}(id, h, d);
        act(wallet(1));
        vm.expectRevert(MockExecutor.InputRefused.selector);
        circle.answer{value: 1 ether}(id, h, d);
    }

    /// Two people look up the fee in a new circle, then both send. With Primus's prices of 26 December 2026, where
    /// making a plain hidden number is free, both must go through.
    function test_two_first_answers_at_once() public {
        EXE.setPrice(16, 0);
        join(id, 0); join(id, 1);
        uint256[2] memory fee = [circle.answerFee(id, wallet(0)), circle.answerFee(id, wallet(1))];
        for (uint256 i; i < 2; ++i) {
            (bytes32 h, bytes memory d) = EXE.encrypt(3, wallet(i), address(circle), i);
            act(wallet(i));
            circle.answer{value: fee[i]}(id, h, d);
        }
        (,, bytes32[] memory c,) = circle.getHandles(id);
        eq(EXE.valueOf(c[0]), 2, "count at 3");
    }

    function test_answer_without_payment() public {
        join(id, 0);
        (bytes32 h, bytes memory d) = EXE.encrypt(3, wallet(0), address(circle), 1);
        act(wallet(0));
        vm.expectRevert(MockExecutor.ZeroAmount.selector);
        circle.answer(id, h, d);
        require(!seats(id)[0].answered);
    }

    function test_count_before_deadline() public {
        say(example);
        vm.warp(deadline(id) - 1);
        act(address(0xCAFE));
        vm.expectRevert(Circle.DeadlineNotPassed.selector);
        circle.count{value: 1 ether}(id);
        eq(ACC.openedCount(), 0, "opened early");
    }

    function wrongPhase(Circle.Phase p) internal { vm.expectRevert(abi.encodeWithSelector(Circle.WrongPhase.selector, p)); }

    function test_every_step_only_once_and_in_order() public {
        say(example);
        act(address(1)); wrongPhase(Circle.Phase.Open); circle.openLevel(id, "", "");
        act(address(1)); wrongPhase(Circle.Phase.Open); circle.openMembers(id, "", "");
        count(id);
        act(address(1)); wrongPhase(Circle.Phase.LevelPending); circle.count{value: 1 ether}(id);
        act(address(1)); wrongPhase(Circle.Phase.LevelPending); circle.openMembers(id, "", "");
        openLevel(id);
        act(address(1)); wrongPhase(Circle.Phase.MembersPending); circle.openLevel(id, "", "");
        eq(members(), 0, "no names before the last step");
        openMembers(id);
        act(address(1)); wrongPhase(Circle.Phase.Formed); circle.count(id);
        act(address(1)); wrongPhase(Circle.Phase.Formed); circle.openMembers(id, "", "");
    }

    function test_not_enough_is_final() public {
        finish(id);
        act(address(1)); wrongPhase(Circle.Phase.NotEnough); circle.count(id);
        act(address(1)); wrongPhase(Circle.Phase.NotEnough); circle.openLevel(id, "", "");
        act(address(1)); wrongPhase(Circle.Phase.NotEnough); circle.openMembers(id, "", "");
    }

    /// Each step fails once (no money sent), then someone else carries on.
    function test_stopped_halfway_then_continued() public {
        say(example);
        vm.warp(deadline(id));
        act(address(1)); vm.expectRevert(MockExecutor.ZeroAmount.selector); circle.count(id);
        require(phase(id) == Circle.Phase.Open);
        count(id);
        (bytes memory r, bytes memory p) = DEC.decrypt(levelHandles(id));
        act(address(1)); vm.expectRevert(MockExecutor.ZeroAmount.selector); circle.openLevel(id, r, p);
        require(phase(id) == Circle.Phase.LevelPending);
        eq(level(id), 0, "level shown too early");
        vm.warp(block.timestamp + 400 days);
        openLevel(id);
        openMembers(id);
        eq(members(), 8, "members");
    }

    // ---- forged results ----

    function forge(bytes32[] memory hs, bytes memory result, bytes4 why, bool signed_, bool membersStep) internal {
        bytes memory p = signed_ ? DEC.signed(hs, result) : bytes("nonsense");
        act(address(0xBAD));
        vm.expectRevert(why);
        if (membersStep) circle.openMembers(id, result, p);
        else circle.openLevel{value: 1 ether}(id, result, p);
    }

    function test_forged_level() public {
        say(example);
        count(id);
        bytes32[] memory hs = levelHandles(id);
        forge(hs, abi.encode(3), HiddenNumbers.BadDecryptionProof.selector, false, false);
        (, bytes memory real) = DEC.decrypt(hs);
        act(address(0xBAD));
        vm.expectRevert(HiddenNumbers.BadDecryptionProof.selector);
        circle.openLevel{value: 1 ether}(id, abi.encode(10), real);
        forge(hs, abi.encode(4), Circle.BadResult.selector, true, false);
        forge(hs, abi.encode(256 + 8), Circle.BadResult.selector, true, false);
        forge(hs, abi.encode(8, 8), Circle.BadResult.selector, true, false);
        forge(hs, "", Circle.BadResult.selector, true, false);
    }

    function test_forged_members() public {
        say(example);
        count(id);
        openLevel(id);
        bytes32[] memory hs = memberHandles(id);
        (bytes memory r, bytes memory p) = DEC.decrypt(hs);
        r[9 * 32 + 31] = 0x01;
        act(address(0xBAD));
        vm.expectRevert(HiddenNumbers.BadDecryptionProof.selector);
        circle.openMembers(id, r, p);
        r[9 * 32 + 31] = 0x02;
        forge(hs, r, Circle.BadResult.selector, true, true);
        r[9 * 32 + 31] = 0x00;
        r[31] = 0x00;
        forge(hs, r, Circle.BadResult.selector, true, true); // 7 members at level 8
        forge(hs, abi.encode(1, 1, 1, 1, 1, 1, 1, 1), Circle.BadResult.selector, true, true);
        require(phase(id) == Circle.Phase.MembersPending);
        openMembers(id);
    }

    function test_result_of_another_circle() public {
        say(example);
        count(id);
        uint256 first = id;
        id = open(10, nums(3, 5, 8, 10));
        say([3, 3, 3, NO, NO, NO, NO, NO, NO, NO]);
        count(id);
        (bytes memory r, bytes memory p) = DEC.decrypt(levelHandles(first));
        act(address(0xBAD));
        vm.expectRevert(HiddenNumbers.BadDecryptionProof.selector);
        circle.openLevel{value: 1 ether}(id, r, p);
    }

    // ---- privacy ----

    function test_only_the_sender_can_read_their_answer() public {
        say(example);
        bytes32 h = circle.answerHandle(id, wallet(0));
        eq(EXE.valueOf(h), 3, "value");
        require(ACC.allowed(h, wallet(0)), "sender");
        require(!ACC.allowed(h, wallet(1)) && !ACC.allowed(h, address(this)) && !ACC.open(h), "someone else can read");
        (,, bytes32[] memory c,) = circle.getHandles(id);
        for (uint256 i; i < c.length; ++i) {
            require(!ACC.open(c[i]) && !ACC.allowed(c[i], address(this)), "count readable by all or the organiser");
            for (uint256 j; j < 10; ++j) require(!ACC.allowed(c[i], wallet(j)), "count readable by a person");
        }
    }

    function test_stranger_cannot_have_an_answer_opened() public {
        say(example);
        finish(id);
        bytes32[] memory hs = new bytes32[](1);
        hs[0] = circle.answerHandle(id, wallet(9));
        act(address(0xBAD));
        vm.expectRevert(abi.encodeWithSelector(MockAccess.SenderNotAllowed.selector, hs[0], address(0xBAD)));
        ACC.allowForDecryption(hs);
        vm.expectRevert(abi.encodeWithSelector(MockDecryption.NotOpen.selector, hs[0]));
        DEC.decrypt(hs);
    }

    // ---- money ----

    function test_contract_never_keeps_money() public { say(example); finish(id); eq(address(circle).balance, 0, "balance"); }

    function test_money_refused_when_nothing_is_charged() public {
        vm.warp(deadline(id));
        act(address(1));
        vm.expectRevert(Circle.NoFeeNeeded.selector);
        circle.count{value: 1}(id);
        id = open(10, nums(3, 5, 8, 10));
        say([NO, NO, NO, NO, NO, NO, NO, NO, NO, NO]);
        count(id);
        (bytes memory r, bytes memory p) = DEC.decrypt(levelHandles(id));
        act(address(1));
        vm.expectRevert(Circle.NoFeeNeeded.selector);
        circle.openLevel{value: 1}(id, r, p);
    }

    // ---- create ----

    function bad(string memory s, uint256[] memory p, uint8[] memory n, uint256 end, bytes4 why) internal {
        vm.expectRevert(why);
        circle.create(s, p, n, uint64(end));
    }

    function test_create_limits() public {
        uint8[] memory n = nums(3, 5, 8, 10);
        uint256 end = block.timestamp + 1 days;
        bytes4 s = Circle.BadStatement.selector;
        bytes4 l = Circle.BadInvitedList.selector;
        bytes4 m = Circle.BadNumbers.selector;
        bytes4 d = Circle.BadDeadline.selector;
        bad("", people(10), n, end, s);
        bad(string(new bytes(1001)), people(10), n, end, s);
        circle.create(string(new bytes(1000)), people(10), n, uint64(end));
        bad("x", people(1), n, end, l);
        bad("x", people(31), n, end, l);
        uint256[] memory p = people(10);
        p[9] = p[0];
        bad("x", p, n, end, l);
        p[9] = 0;
        bad("x", p, n, end, l);
        bad("x", people(10), new uint8[](0), end, m);
        bad("x", people(10), new uint8[](7), end, m);
        bad("x", people(10), nums(1, 5, 8, 10), end, m);
        bad("x", people(10), nums(3, 3, 8, 10), end, m);
        bad("x", people(10), nums(3, 8, 5, 10), end, m);
        bad("x", people(10), nums(3, 5, 8, 9), end, m);
        bad("x", people(10), nums(3, 5, 8, 12), end, m);
        bad("x", people(10), n, block.timestamp, d);
        bad("x", people(10), n, block.timestamp + 365 days + 1, d);
    }

    function test_two_people() public {
        uint8[] memory n = new uint8[](1);
        n[0] = 2;
        id = open(2, n);
        for (uint256 i; i < 2; ++i) { join(id, i); answer(id, i, 2); }
        finish(id);
        eq(members(), 2, "members");
    }

    function test_reading_back() public {
        (string memory s, address o, uint64 d, uint256[] memory p, uint8[] memory n, Circle.Phase f, uint8 l,) = circle.getCircle(id);
        require(keccak256(bytes(s)) == keccak256("We will move this project to a new home on 1 March."));
        require(o == address(this) && d == T0 + 1 days && p.length == 10 && p[9] == account(9) && n.length == 4 && n[2] == 8);
        require(f == Circle.Phase.Open && l == 0);
        vm.expectRevert(Circle.NoSuchCircle.selector);
        circle.getCircle(id + 1);
        vm.expectRevert(Circle.AccountNotProven.selector);
        circle.answerHandle(id, address(5));
    }

    /// Money could only come back in through a call made by Primus's contract while we are calling it.
    function test_cannot_be_reentered() public {
        join(id, 0);
        vm.etch(address(EXE), address(new Reenter(circle, id)).code);
        act(wallet(0));
        vm.expectRevert(Circle.Busy.selector);
        circle.answer{value: 1}(id, 0, "");
    }
}

contract Reenter {
    Circle immutable C;
    uint256 immutable ID;
    constructor(Circle c, uint256 id) { (C, ID) = (c, id); }
    fallback() external payable { C.answer(ID, 0, ""); }
}

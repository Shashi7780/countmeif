// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Base} from "./Base.sol";
import {Circle} from "../src/Circle.sol";

/// Random people doing random things in a random order, on two circles at once.
contract Handler is Base {
    uint256 constant N = 6;
    uint256 public ended;
    uint256 public formed;
    mapping(uint256 => uint256[]) said; // what each person last said, in the clear, kept only by the test
    mapping(uint256 => mapping(uint256 => bool)) joined;

    constructor() {
        setUp();
        uint8[] memory n = new uint8[](3);
        (n[0], n[1], n[2]) = (2, 4, 6);
        for (uint256 i = 1; i < 3; ++i) { open(N, n); for (uint256 j; j < N; ++j) said[i].push(NO); }
    }

    function target() external view returns (Circle) { return circle; }
    function _id(uint256 r) private pure returns (uint256) { return 1 + r % 2; }
    function _live(uint256 id) private view returns (bool) { return block.timestamp < deadline(id); }

    function doAnswer(uint256 r, uint256 who, uint256 pick) external {
        uint256 id = _id(r);
        who %= N;
        if (!_live(id)) return;
        if (!joined[id][who]) { join(id, who); joined[id][who] = true; }
        uint8 v = [uint8(2), 2, 4, 4, 6, NO][pick % 6];
        answer(id, who, v);
        said[id][who] = v;
    }

    function doWait(uint256 r) external { if (r % 8 == 0) vm.warp(block.timestamp + 12 hours); }

    function doNext(uint256 r) external {
        uint256 id = _id(r);
        Circle.Phase p = phase(id);
        if (p == Circle.Phase.Open && !_live(id)) count(id);
        else if (p == Circle.Phase.LevelPending) openLevel(id);
        else if (p == Circle.Phase.MembersPending) openMembers(id);
        else return;
        p = phase(id);
        if (p == Circle.Phase.Formed || p == Circle.Phase.NotEnough) { ++ended; if (p == Circle.Phase.Formed) ++formed; }
    }

    function check() external view {
        uint256 mayBeOpen;
        for (uint256 id = 1; id < 3; ++id) {
            Circle.Phase p = phase(id);
            Circle.Seat[] memory s = seats(id);
            (bool[] memory want, uint256 size) = slowGroup(said[id]);
            uint256 shown;
            for (uint256 i; i < s.length; ++i) {
                if (s[i].isMember) ++shown;
                if (p == Circle.Phase.Formed) require(s[i].isMember == want[s[i].account - account(0)], "different group");
                require(!ACC.open(circle.answerHandle(id, s[i].wallet)) || !s[i].answered, "an answer was opened");
            }
            (bytes32 lv, bytes32[] memory ms, bytes32[] memory cs, uint256[] memory an) = circle.getHandles(id);
            for (uint256 i; i < cs.length; ++i) require(!ACC.open(cs[i]), "a count was opened");
            if (lv != 0) ++mayBeOpen;
            mayBeOpen += ms.length;
            if (p == Circle.Phase.Formed) { eq(shown, size, "size"); eq(ms.length, an.length, "opened"); }
            else { eq(shown, 0, "names shown early"); }
            if (p == Circle.Phase.NotEnough) { eq(size, 0, "a group existed"); eq(ms.length, 0, "opened after not enough"); }
            if (_live(id)) require(p == Circle.Phase.Open && lv == 0, "looked early");
        }
        eq(ACC.openedCount(), mayBeOpen, "something else was opened");
        eq(address(circle).balance, 0, "money kept");
    }
}

contract CircleInvariants {
    Handler h;

    function setUp() public { h = new Handler(); }
    function targetContracts() public view returns (address[] memory t) { t = new address[](1); t[0] = address(h); }

    struct FuzzSelector { address addr; bytes4[] selectors; }

    function targetSelectors() public view returns (FuzzSelector[] memory t) {
        t = new FuzzSelector[](1);
        t[0].addr = address(h);
        t[0].selectors = new bytes4[](5);
        (t[0].selectors[0], t[0].selectors[1], t[0].selectors[2]) = (Handler.doAnswer.selector, Handler.doAnswer.selector, Handler.doWait.selector);
        (t[0].selectors[3], t[0].selectors[4]) = (Handler.doNext.selector, Handler.doNext.selector);
    }

    function invariant_group_is_right_and_nothing_else_is_opened() public view { h.check(); }
}

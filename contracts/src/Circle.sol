// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {AccountProofs} from "./AccountProofs.sol";
import {HiddenNumbers} from "./HiddenNumbers.sol";

/// @title Circles: "count me in if at least N of us are in", with N hidden
/// @notice Each invited GitHub account gives one hidden answer. After the deadline the contract finds the largest
///         group in which everyone's own condition is met, and publishes that group or nothing.
/// @dev No owner, no upgrades, no fee of our own. The organiser has no power after creating a circle.
///
///      How a hidden answer is read:
///        - a listed number N means "in if at least N people are in, me included"
///        - 255 means "no"
///        - any other number counts as the next listed number up, or as "no" if there is none. Nobody is ever
///          counted in below the number they gave, and nobody can tell that they did this.
contract Circle is AccountProofs, HiddenNumbers {
    enum Phase {
        Open, // taking answers, or past the deadline and not counted yet
        LevelPending, // counted, waiting for the level to be opened
        MembersPending, // a group formed, waiting for its members to be opened
        Formed,
        NotEnough
    }

    struct Seat {
        uint256 account;
        address wallet;
        bool answered;
        bool isMember; // meaningful only once the phase is Formed
    }

    struct Data {
        string statement;
        uint256[] invited;
        uint8[] numbers;
        Seat[] seats;
        address organiser;
        uint64 deadline;
        Phase phase;
        uint8 level;
        bytes32 levelHandle;
        uint256[] answeredSeats; // in the order they first answered
        bytes32[] counts; // counts[i]: hidden number of people whose number is numbers[i] or less
        bytes32[] memberHandles; // same order as answeredSeats
        mapping(uint256 account => bool) isInvited;
        mapping(address wallet => uint256) seatPlusOne;
        mapping(uint256 seat => bytes32) answers;
        mapping(uint256 seat => bytes32[]) marks; // what a seat added to each count, to take it out again
    }

    uint256 public constant MAX_INVITED = 30;
    uint256 public constant MAX_NUMBERS = 6;
    uint256 public constant MAX_STATEMENT_BYTES = 1000;
    uint256 public constant MAX_DURATION = 365 days;

    uint256 public circleCount;
    mapping(uint256 id => Data) private circles;
    bool private transient busy;

    event Created(uint256 indexed circle, address indexed organiser, uint64 deadline);
    event Answered(uint256 indexed circle, uint256 indexed account);
    event Counted(uint256 indexed circle, bytes32 levelHandle);
    event GroupFormed(uint256 indexed circle, uint256 level, uint256 size);
    event NotEnoughThisTime(uint256 indexed circle);

    error Busy();
    error BadStatement();
    error BadInvitedList();
    error BadNumbers();
    error BadDeadline();
    error NoSuchCircle();
    error NotInvited();
    error AccountNotProven();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error WrongPhase(Phase phase);
    error BadResult();
    error NoFeeNeeded();

    modifier oneAtATime() {
        if (busy) revert Busy();
        busy = true;
        _;
        busy = false;
    }

    constructor(address primusSigner) AccountProofs(primusSigner) {}

    // ---- Create ----

    /// @param statement Public and permanent. Untrusted text: show it as plain text only.
    /// @param invited GitHub account ids, each once.
    /// @param numbers What people can pick, rising. The last must equal the number of people invited, because a
    ///        lower or higher top number lets outsiders work out more answers from the published group.
    function create(string calldata statement, uint256[] calldata invited, uint8[] calldata numbers, uint64 deadline)
        external
        returns (uint256 id)
    {
        if (bytes(statement).length == 0 || bytes(statement).length > MAX_STATEMENT_BYTES) revert BadStatement();
        if (invited.length < 2 || invited.length > MAX_INVITED) revert BadInvitedList();
        if (numbers.length == 0 || numbers.length > MAX_NUMBERS) revert BadNumbers();
        if (deadline <= block.timestamp || deadline > block.timestamp + MAX_DURATION) revert BadDeadline();

        id = ++circleCount;
        Data storage c = circles[id];
        uint256 previous = 1; // so the lowest allowed number is 2
        for (uint256 i; i < numbers.length; ++i) {
            if (numbers[i] <= previous) revert BadNumbers();
            previous = numbers[i];
        }
        if (previous != invited.length) revert BadNumbers();
        for (uint256 i; i < invited.length; ++i) {
            if (invited[i] == 0 || c.isInvited[invited[i]]) revert BadInvitedList();
            c.isInvited[invited[i]] = true;
        }
        c.statement = statement;
        c.invited = invited;
        c.numbers = numbers;
        c.organiser = msg.sender;
        c.deadline = deadline;
        emit Created(id, msg.sender, deadline);
    }

    // ---- Before the deadline ----

    /// @notice Take your seat: prove that your GitHub account chose this wallet for this circle.
    function join(uint256 id, GistProof calldata proof) external {
        Data storage c = _beforeDeadline(id);
        if (!c.isInvited[proof.account]) revert NotInvited();
        _link(id, msg.sender, proof);
        c.seats.push(Seat(proof.account, msg.sender, false, false));
        c.seatPlusOne[msg.sender] = c.seats.length;
    }

    /// @notice Send your hidden answer, or replace the one you sent before. Send `answerFee` with it.
    function answer(uint256 id, bytes32 input, bytes calldata inputProof) external payable oneAtATime {
        Data storage c = _beforeDeadline(id);
        uint256 seat = c.seatPlusOne[msg.sender];
        if (seat == 0) revert AccountNotProven();
        --seat;
        bool changing = c.seats[seat].answered;
        bool first = c.counts.length == 0;

        _payPrimus();
        bytes32 value = _input(input, inputProof);
        for (uint256 i; i < c.numbers.length; ++i) {
            bytes32 mark = _asNumber(_atMost(value, c.numbers[i]));
            // Starting from a hidden 0 makes the first answer cost the same as the next. Otherwise, of several
            // people who answer at once in a new circle, all but one would have sent the wrong fee.
            bytes32 total = first ? _plain(0) : c.counts[i];
            if (changing) total = _sub(total, c.marks[seat][i]);
            total = _add(total, mark);
            _keep(mark);
            _keep(total);
            if (first) c.counts.push(total);
            else c.counts[i] = total;
            if (changing) c.marks[seat][i] = mark;
            else c.marks[seat].push(mark);
        }
        _keep(value);
        _showTo(value, msg.sender);
        c.answers[seat] = value;
        if (!changing) {
            c.seats[seat].answered = true;
            c.answeredSeats.push(seat);
        }
        emit Answered(id, c.seats[seat].account);
    }

    // ---- After the deadline. Anyone can do each step, and try again if one fails ----

    /// @notice Step 1: count under encryption and let everyone open the level, and only the level.
    /// @dev If fewer people answered than the lowest number, that is already public, so nothing needs counting.
    function count(uint256 id) external payable oneAtATime {
        Data storage c = _get(id);
        if (block.timestamp < c.deadline) revert DeadlineNotPassed();
        if (c.phase != Phase.Open) revert WrongPhase(c.phase);
        if (c.answeredSeats.length < c.numbers[0]) return _finishEmpty(id, c);

        c.phase = Phase.LevelPending;
        _payPrimus();
        bytes32 level = _plain(0);
        for (uint256 i; i < c.numbers.length; ++i) {
            uint8 n = c.numbers[i];
            level = _select(_atLeast(c.counts[i], n), _plain(n), level);
        }
        _keep(level);
        c.levelHandle = level;
        bytes32[] memory one = new bytes32[](1);
        one[0] = level;
        _openToAll(one);
        emit Counted(id, level);
    }

    /// @notice Step 2: bring the opened level. If it is 0 the circle ends here and nothing else is ever opened.
    ///         Otherwise one yes or no per person can be opened. Send `membersFee` with it unless the level is 0.
    function openLevel(uint256 id, bytes calldata result, bytes calldata proof) external payable oneAtATime {
        Data storage c = _get(id);
        if (c.phase != Phase.LevelPending) revert WrongPhase(c.phase);
        bytes32[] memory one = new bytes32[](1);
        one[0] = c.levelHandle;
        _checkOpened(one, result, proof);
        if (result.length != 32) revert BadResult();
        uint256 level = uint256(bytes32(result));
        if (level == 0) return _finishEmpty(id, c);
        bool listed;
        for (uint256 i; i < c.numbers.length; ++i) if (c.numbers[i] == level) listed = true;
        if (!listed) revert BadResult();

        c.level = uint8(level);
        c.phase = Phase.MembersPending;
        _payPrimus();
        uint256 n = c.answeredSeats.length;
        bytes32[] memory handles = new bytes32[](n);
        for (uint256 i; i < n; ++i) {
            handles[i] = _atMost(c.answers[c.answeredSeats[i]], uint8(level));
            _keep(handles[i]);
        }
        c.memberHandles = handles;
        _openToAll(handles);
    }

    /// @notice Step 3: bring the opened yes or no of each person. All members appear in this one transaction.
    function openMembers(uint256 id, bytes calldata result, bytes calldata proof) external oneAtATime {
        Data storage c = _get(id);
        if (c.phase != Phase.MembersPending) revert WrongPhase(c.phase);
        _checkOpened(c.memberHandles, result, proof);
        uint256 n = c.answeredSeats.length;
        if (result.length != n * 32) revert BadResult();
        uint256 size;
        for (uint256 i; i < n; ++i) {
            uint256 word = uint256(bytes32(result[i * 32:i * 32 + 32]));
            if (word > 1) revert BadResult();
            if (word == 1) {
                c.seats[c.answeredSeats[i]].isMember = true;
                ++size;
            }
        }
        if (size < c.level) revert BadResult();
        c.phase = Phase.Formed;
        emit GroupFormed(id, c.level, size);
    }

    // ---- Reading ----

    function getCircle(uint256 id)
        external
        view
        returns (
            string memory statement,
            address organiser,
            uint64 deadline,
            uint256[] memory invited,
            uint8[] memory numbers,
            Phase phase,
            uint8 level,
            Seat[] memory seats
        )
    {
        Data storage c = _get(id);
        return (c.statement, c.organiser, c.deadline, c.invited, c.numbers, c.phase, c.level, c.seats);
    }

    /// @notice The hidden values, for anyone checking a result. `members` follows the order of `answeredSeats`.
    function getHandles(uint256 id)
        external
        view
        returns (bytes32 level, bytes32[] memory members, bytes32[] memory counts, uint256[] memory answeredSeats)
    {
        Data storage c = _get(id);
        return (c.levelHandle, c.memberHandles, c.counts, c.answeredSeats);
    }

    /// @notice Your own hidden answer. Only the wallet that sent it can open it.
    function answerHandle(uint256 id, address wallet) external view returns (bytes32) {
        Data storage c = _get(id);
        uint256 seat = c.seatPlusOne[wallet];
        if (seat == 0) revert AccountNotProven();
        return c.answers[seat - 1];
    }

    /// @notice What Primus charges for `answer` right now.
    function answerFee(uint256 id, address wallet) external view returns (uint256) {
        Data storage c = _get(id);
        uint256[256] memory p = _prices();
        uint256 seat = c.seatPlusOne[wallet];
        uint256 each = p[PRICE_OF_AT_MOST] + p[PRICE_OF_YES_TO_ONE] + p[PRICE_OF_ADD];
        if (c.counts.length == 0) each += p[PRICE_OF_PLAIN_NUMBER]; // free when this was written
        if (seat != 0 && c.seats[seat - 1].answered) each += p[PRICE_OF_SUB];
        return p[PRICE_OF_INPUT] + each * c.numbers.length;
    }

    /// @notice What Primus charges for `count` right now.
    function countFee(uint256 id) external view returns (uint256) {
        Data storage c = _get(id);
        if (c.answeredSeats.length < c.numbers[0]) return 0;
        uint256[256] memory p = _prices();
        return p[PRICE_OF_PLAIN_NUMBER] + (p[PRICE_OF_AT_LEAST] + p[PRICE_OF_SELECT] + p[PRICE_OF_PLAIN_NUMBER]) * c.numbers.length;
    }

    /// @notice What Primus charges for `openLevel` right now, if the level is above 0.
    function membersFee(uint256 id) external view returns (uint256) {
        return _prices()[PRICE_OF_AT_MOST] * _get(id).answeredSeats.length;
    }

    // ---- Inside ----

    /// @dev One fixed ending, the same whatever the reason. Money sent by mistake is refused, not kept.
    function _finishEmpty(uint256 id, Data storage c) private {
        if (msg.value != 0) revert NoFeeNeeded();
        c.phase = Phase.NotEnough;
        emit NotEnoughThisTime(id);
    }

    function _get(uint256 id) private view returns (Data storage c) {
        c = circles[id];
        if (c.organiser == address(0)) revert NoSuchCircle();
    }

    function _beforeDeadline(uint256 id) private view returns (Data storage c) {
        c = _get(id);
        if (block.timestamp >= c.deadline) revert DeadlinePassed();
    }
}

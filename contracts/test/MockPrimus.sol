// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

/// LOCAL SIMULATION. Stand-ins for Primus's three contracts. Values are kept in the clear so tests can check them.
/// It keeps Primus's rules that matter: who may use a value, one payment per transaction, and exact prices.
contract MockAccess {
    mapping(bytes32 => mapping(address => bool)) public allowed;
    mapping(uint256 => mapping(bytes32 => mapping(address => bool))) public briefly;
    mapping(bytes32 => bool) public open;
    bytes32[] public opened;
    uint256 public tx_ = 1;

    error SenderNotAllowed(bytes32 handle, address who);

    function nextTx() external { ++tx_; }
    function openedCount() external view returns (uint256) { return opened.length; }
    function canUse(bytes32 h, address who) public view returns (bool) { return allowed[h][who] || briefly[tx_][h][who]; }
    function made(bytes32 h, address who) external { briefly[tx_][h][who] = true; }

    function accessPolicy(bytes32 h, address who, uint8 permission) external {
        require(permission == 0, "mock: only persistent");
        if (!canUse(h, msg.sender)) revert SenderNotAllowed(h, msg.sender);
        allowed[h][who] = true;
    }

    function allowForDecryption(bytes32[] calldata hs) external {
        for (uint256 i; i < hs.length; ++i) {
            if (!canUse(hs[i], msg.sender)) revert SenderNotAllowed(hs[i], msg.sender);
            open[hs[i]] = true;
            opened.push(hs[i]);
        }
    }
}

contract MockExecutor {
    MockAccess constant ACCESS = MockAccess(0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5);
    struct OpPrice { uint8 op; uint256 price; }
    mapping(bytes32 => uint256) public valueOf;
    mapping(bytes32 => uint8) public typeOf;
    mapping(uint8 => uint256) price;
    uint256 n;
    uint256 paidIn;
    uint256 public credit;

    error ZeroAmount();
    error PaidTwice();
    error NotEnoughFee();
    error InputRefused();
    error WrongUser();

    function setPrices() external {
        (price[1], price[2], price[11], price[13], price[15], price[16], price[17], price[18]) =
            (108e12, 109e12, 72e12, 73e12, 36e12, 1e12, 2e12, 45e11);
    }

    function setPrice(uint8 op, uint256 p) external { price[op] = p; }

    function getAllOpPrices() external view returns (OpPrice[] memory p) {
        p = new OpPrice[](19);
        for (uint8 i; i < 19; ++i) p[i] = OpPrice(i, price[i]);
    }

    function chargeFee(address user) external payable {
        if (msg.value == 0) revert ZeroAmount();
        if (user != tx.origin) revert WrongUser();
        if (paidIn == ACCESS.tx_()) revert PaidTwice();
        paidIn = ACCESS.tx_();
        credit = msg.value;
    }

    function encrypt(uint256 v, address user, address forContract, uint256 salt) external pure returns (bytes32, bytes memory) {
        bytes memory data = abi.encode(v, salt);
        return (keccak256(abi.encode(data, user, forContract)), data);
    }

    function verifyAttestation(bytes32 input, address user, bytes calldata data, uint8 t) external returns (bytes32) {
        if (keccak256(abi.encode(data, user, msg.sender)) != input) revert InputRefused();
        (uint256 v,) = abi.decode(data, (uint256, uint256));
        return _make(17, v, t);
    }

    function trivialEncrypt(uint256 v, uint8 t) external returns (bytes32) { return _make(16, v, t); }

    function fheAdd(bytes32 a, bytes32 b, bytes1) external returns (bytes32) {
        return _make(1, _use(a, 1) + _use(b, 1), 1);
    }

    function fheSub(bytes32 a, bytes32 b, bytes1) external returns (bytes32) {
        unchecked { return _make(2, _use(a, 1) - _use(b, 1), 1); }
    }

    function fheLe(bytes32 a, bytes32 b, bytes1 s) external returns (bytes32) {
        require(s == 0x01, "mock: plain right side");
        return _make(13, _use(a, 1) <= uint256(b) ? 1 : 0, 0);
    }

    function fheGe(bytes32 a, bytes32 b, bytes1 s) external returns (bytes32) {
        require(s == 0x01, "mock: plain right side");
        return _make(11, _use(a, 1) >= uint256(b) ? 1 : 0, 0);
    }

    function fheCast(bytes32 a, uint8 t) external returns (bytes32) { return _make(18, _use(a, 0), t); }

    function fheIfThenElse(bytes32 c, bytes32 a, bytes32 b) external returns (bytes32) {
        (uint256 x, uint256 y) = (_use(a, 1), _use(b, 1));
        return _make(15, _use(c, 0) == 1 ? x : y, 1);
    }

    function _use(bytes32 h, uint8 t) private view returns (uint256) {
        require(ACCESS.canUse(h, msg.sender), "mock: no access");
        require(typeOf[h] == t, "mock: wrong type");
        return valueOf[h];
    }

    function _make(uint8 op, uint256 v, uint8 t) private returns (bytes32 h) {
        if (credit < price[op]) revert NotEnoughFee();
        credit -= price[op];
        h = keccak256(abi.encode("handle", ++n));
        valueOf[h] = t == 1 ? uint256(uint8(v)) : v;
        typeOf[h] = t;
        ACCESS.made(h, msg.sender);
    }
}

contract MockDecryption {
    MockAccess constant ACCESS = MockAccess(0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5);
    MockExecutor constant EXECUTOR = MockExecutor(0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb);

    error NotOpen(bytes32 handle);

    /// What Primus's key holders would return, only for values marked open.
    function decrypt(bytes32[] memory hs) external view returns (bytes memory result, bytes memory proof) {
        for (uint256 i; i < hs.length; ++i) {
            if (!ACCESS.open(hs[i])) revert NotOpen(hs[i]);
            result = bytes.concat(result, bytes32(EXECUTOR.valueOf(hs[i])));
        }
        proof = signed(hs, result);
    }

    /// Lets a test ask "what if the key holders signed something odd?"
    function signed(bytes32[] memory hs, bytes memory result) public pure returns (bytes memory) {
        return abi.encode(keccak256(abi.encode("stand-in for two signatures", hs, result)));
    }

    /// Returns false for a bad proof, instead of reverting. A contract that ignores the answer would be fooled.
    function verifyPublicDecryptionEIP712KMSSignature(bytes32[] calldata hs, bytes calldata result, bytes calldata proof)
        external pure returns (bool)
    {
        return keccak256(proof) == keccak256(signed(hs, result));
    }
}

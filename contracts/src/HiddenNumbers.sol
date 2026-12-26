// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

interface IFheExecutor {
    struct Price {
        uint8 op;
        uint256 price;
    }

    function getAllOpPrices() external view returns (Price[] memory);
    function chargeFee(address user) external payable;
    function verifyAttestation(bytes32 input, address user, bytes calldata data, uint8 fheType) external returns (bytes32);
    function trivialEncrypt(uint256 value, uint8 fheType) external returns (bytes32);
    function fheAdd(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheSub(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheLe(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheGe(bytes32 a, bytes32 b, bytes1 scalar) external returns (bytes32);
    function fheCast(bytes32 a, uint8 fheType) external returns (bytes32);
    function fheIfThenElse(bytes32 condition, bytes32 a, bytes32 b) external returns (bytes32);
}

interface IFheAccess {
    function accessPolicy(bytes32 handle, address account, uint8 permission) external;
    function allowForDecryption(bytes32[] calldata handles) external;
}

interface IFheDecryption {
    function verifyPublicDecryptionEIP712KMSSignature(bytes32[] calldata handles, bytes calldata result, bytes calldata proof)
        external
        returns (bool);
}

/// @title Adding and comparing numbers nobody can read
/// @dev The work is done by Primus FHE. The addresses are for BNB testnet, so any other chain is refused.
abstract contract HiddenNumbers {
    IFheExecutor internal constant EXECUTOR = IFheExecutor(0xfA1f2CF8B46BA9D0FCa7b6AD484dc69E4A0E1ceb);
    IFheAccess internal constant ACCESS = IFheAccess(0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5);
    IFheDecryption internal constant DECRYPTION = IFheDecryption(0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7);

    uint8 internal constant UINT8 = 1;
    uint8 internal constant PRICE_OF_ADD = 1;
    uint8 internal constant PRICE_OF_SUB = 2;
    uint8 internal constant PRICE_OF_AT_LEAST = 11;
    uint8 internal constant PRICE_OF_AT_MOST = 13;
    uint8 internal constant PRICE_OF_SELECT = 15;
    uint8 internal constant PRICE_OF_PLAIN_NUMBER = 16;
    uint8 internal constant PRICE_OF_INPUT = 17;
    uint8 internal constant PRICE_OF_YES_TO_ONE = 18;

    bytes1 private constant BOTH_HIDDEN = 0x00;
    bytes1 private constant RIGHT_IS_PLAIN = 0x01;
    uint8 private constant FOR_GOOD = 0;

    error WrongChain(uint256 chainId);
    error BadDecryptionProof();

    constructor() {
        if (block.chainid != 97) revert WrongChain(block.chainid);
    }

    /// @dev Call once, before any calculation. Primus gives no change, so send the exact fee.
    function _payPrimus() internal {
        EXECUTOR.chargeFee{value: msg.value}(msg.sender);
    }

    function _input(bytes32 input, bytes calldata proof) internal returns (bytes32) {
        return EXECUTOR.verifyAttestation(input, msg.sender, proof, UINT8);
    }

    function _plain(uint8 value) internal returns (bytes32) {
        return EXECUTOR.trivialEncrypt(value, UINT8);
    }

    function _add(bytes32 a, bytes32 b) internal returns (bytes32) {
        return EXECUTOR.fheAdd(a, b, BOTH_HIDDEN);
    }

    function _sub(bytes32 a, bytes32 b) internal returns (bytes32) {
        return EXECUTOR.fheSub(a, b, BOTH_HIDDEN);
    }

    function _atMost(bytes32 a, uint8 value) internal returns (bytes32) {
        return EXECUTOR.fheLe(a, bytes32(uint256(value)), RIGHT_IS_PLAIN);
    }

    function _atLeast(bytes32 a, uint8 value) internal returns (bytes32) {
        return EXECUTOR.fheGe(a, bytes32(uint256(value)), RIGHT_IS_PLAIN);
    }

    function _asNumber(bytes32 yesNo) internal returns (bytes32) {
        return EXECUTOR.fheCast(yesNo, UINT8);
    }

    function _select(bytes32 condition, bytes32 a, bytes32 b) internal returns (bytes32) {
        return EXECUTOR.fheIfThenElse(condition, a, b);
    }

    /// @dev Lets this contract use the value in later transactions.
    function _keep(bytes32 handle) internal {
        ACCESS.accessPolicy(handle, address(this), FOR_GOOD);
    }

    /// @dev Lets one wallet read the value for itself.
    function _showTo(bytes32 handle, address wallet) internal {
        ACCESS.accessPolicy(handle, wallet, FOR_GOOD);
    }

    /// @dev From now on anyone can have these values opened. This cannot be undone.
    function _openToAll(bytes32[] memory handles) internal {
        ACCESS.allowForDecryption(handles);
    }

    function _checkOpened(bytes32[] memory handles, bytes calldata result, bytes calldata proof) internal {
        if (!DECRYPTION.verifyPublicDecryptionEIP712KMSSignature(handles, result, proof)) revert BadDecryptionProof();
    }

    /// @dev Today's price of each operation, by its number.
    function _prices() internal view returns (uint256[256] memory p) {
        IFheExecutor.Price[] memory list = EXECUTOR.getAllOpPrices();
        for (uint256 i; i < list.length; ++i) p[list[i].op] = list[i].price;
    }
}

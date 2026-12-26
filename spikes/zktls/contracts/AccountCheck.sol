// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// THROWAWAY SPIKE. Checks that the owner of a public GitHub gist claimed one seat, for one wallet, in one circle.
/// It never parses the proof. It rebuilds the only text it would accept and checks that Primus signed exactly that.
contract AccountCheck {
    address public immutable primusSigner;
    uint256 public constant MAX_AGE = 15 minutes;
    uint256 public constant MAX_AHEAD = 2 minutes;

    uint256 public circles;
    mapping(uint256 => address) public host;
    mapping(uint256 => mapping(uint256 => bool)) public invited; // circle, account
    mapping(uint256 => mapping(uint256 => address)) public walletOf; // circle, account
    mapping(uint256 => mapping(address => uint256)) public accountOf; // circle, wallet

    event Joined(uint256 indexed circle, uint256 indexed account, address wallet);

    error WrongChain();
    error BadGistId();
    error NotInvited();
    error AccountAlreadyUsed();
    error WalletAlreadyUsed();
    error ProofTooOld();
    error ProofFromFuture();
    error NotSignedByPrimus();

    constructor(address signer) {
        if (block.chainid != 97) revert WrongChain();
        require(signer != address(0));
        primusSigner = signer;
    }

    function create(uint256[] calldata accounts) external returns (uint256 id) {
        id = ++circles;
        host[id] = msg.sender;
        for (uint256 i; i < accounts.length; ++i) {
            require(accounts[i] != 0);
            invited[id][accounts[i]] = true;
        }
    }

    /// The exact text the person puts in their gist description.
    function textFor(uint256 circle, address wallet) public view returns (string memory) {
        return string.concat("countmeif:", _dec(block.chainid), ":", _hex(address(this)), ":", _dec(circle), ":", _hex(wallet));
    }

    function join(uint256 circle, uint256 account, string calldata gistId, uint64 timestampMs, bytes calldata signature) external {
        if (!invited[circle][account]) revert NotInvited();
        if (walletOf[circle][account] != address(0)) revert AccountAlreadyUsed();
        if (accountOf[circle][msg.sender] != 0) revert WalletAlreadyUsed();
        uint256 t = timestampMs / 1000;
        if (t > block.timestamp + MAX_AHEAD) revert ProofFromFuture();
        if (t + MAX_AGE < block.timestamp) revert ProofTooOld();
        if (signerFor(msg.sender, textFor(circle, msg.sender), account, gistId, timestampMs, signature) != primusSigner) revert NotSignedByPrimus();
        walletOf[circle][account] = msg.sender;
        accountOf[circle][msg.sender] = account;
        emit Joined(circle, account, msg.sender);
    }

    /// Who signed a proof with exactly these contents? Zero if the signature is malformed.
    function signerFor(address wallet, string memory description, uint256 account, string calldata gistId, uint64 timestampMs, bytes calldata sig)
        public pure returns (address)
    {
        _checkGistId(bytes(gistId));
        bytes32 request = keccak256(abi.encodePacked("https://api.github.com/gists/", gistId, "GET"));
        bytes32 response = keccak256("ownerId$.owner.iddescription$.description");
        string memory data = string.concat('{"description":"', description, '","ownerId":"', _dec(account), '"}');
        bytes32 h = keccak256(abi.encodePacked(wallet, request, response, data,
            '[{"op":"REVEAL_STRING","field":"$.owner.id","reveal_id":"ownerId"},{"op":"REVEAL_STRING","field":"$.description","reveal_id":"description"}]',
            timestampMs, '{"algorithmType":"proxytls"}'));
        if (sig.length != 65) return address(0);
        bytes32 r = bytes32(sig[0:32]);
        bytes32 s = bytes32(sig[32:64]);
        uint8 v = uint8(sig[64]);
        if (uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0) return address(0);
        return ecrecover(h, v, r, s);
    }

    function _checkGistId(bytes calldata b) private pure {
        if (b.length < 20 || b.length > 40) revert BadGistId();
        for (uint256 i; i < b.length; ++i) {
            bytes1 c = b[i];
            if (!((c >= "0" && c <= "9") || (c >= "a" && c <= "f"))) revert BadGistId();
        }
    }

    function _dec(uint256 v) private pure returns (string memory) {
        if (v == 0) return "0";
        uint256 n; for (uint256 x = v; x != 0; x /= 10) ++n;
        bytes memory o = new bytes(n);
        while (v != 0) { o[--n] = bytes1(uint8(48 + v % 10)); v /= 10; }
        return string(o);
    }

    function _hex(address a) private pure returns (string memory) {
        bytes16 d = "0123456789abcdef"; bytes memory o = new bytes(42); uint160 v = uint160(a);
        o[0] = "0"; o[1] = "x";
        for (uint256 i = 41; i > 1; --i) { o[i] = d[v & 15]; v >>= 4; }
        return string(o);
    }
}

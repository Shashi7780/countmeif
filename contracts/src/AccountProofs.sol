// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

/// @title Links a wallet to a GitHub account, for one circle
/// @notice The person makes a gist whose description names this contract, the circle and their wallet.
///         Primus reads that gist from GitHub and signs what it saw.
/// @dev The proof is never parsed. This contract rebuilds the only text it would accept, from values it checks
///      itself, and asks whether Primus signed exactly that. Anything extra or different changes the hash.
///      Request headers are not part of a Primus signature, so they are not checked.
abstract contract AccountProofs {
    struct GistProof {
        uint256 account; // GitHub's numeric account id. Names can change, this cannot
        string gistId;
        string createdAt; // as GitHub writes it, for example 2026-12-26T18:37:49Z
        uint64 timestampMs; // when Primus made the proof
        bytes signature;
    }

    uint256 public constant MAX_PROOF_AGE = 15 minutes;
    uint256 public constant MAX_CLOCK_LEAD = 2 minutes;
    uint256 private constant HALF_ORDER = 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;
    bytes16 private constant HEX = "0123456789abcdef";

    /// @notice The key Primus signs proofs with. If Primus changes it, this contract stops accepting new proofs.
    address public immutable PRIMUS_SIGNER;

    mapping(uint256 circle => mapping(uint256 account => address)) public walletOf;
    mapping(uint256 circle => mapping(address wallet => uint256)) public accountOf;

    event AccountProven(uint256 indexed circle, uint256 indexed account, address indexed wallet);

    error NoSigner();
    error BadGistId();
    error BadGistTime();
    error ProofTooOld();
    error ProofFromFuture();
    error NotSignedByPrimus();
    error AccountAlreadyUsed();
    error WalletAlreadyUsed();

    constructor(address primusSigner) {
        if (primusSigner == address(0)) revert NoSigner();
        PRIMUS_SIGNER = primusSigner;
    }

    /// @notice The exact gist description this wallet needs for this circle.
    function gistText(uint256 circle, address wallet) public view returns (string memory) {
        return string.concat(
            "countmeif:", _decimal(block.chainid), ":", _hex(address(this)), ":", _decimal(circle), ":", _hex(wallet)
        );
    }

    function _link(uint256 circle, address wallet, GistProof calldata p) internal {
        if (walletOf[circle][p.account] != address(0)) revert AccountAlreadyUsed();
        if (accountOf[circle][wallet] != 0) revert WalletAlreadyUsed();
        uint256 madeAt = p.timestampMs / 1000;
        if (madeAt > block.timestamp + MAX_CLOCK_LEAD) revert ProofFromFuture();
        if (madeAt + MAX_PROOF_AGE < block.timestamp) revert ProofTooOld();
        _checkGistId(bytes(p.gistId));
        _checkGistTime(bytes(p.createdAt));
        if (_recover(_proofHash(circle, wallet, p), p.signature) != PRIMUS_SIGNER) revert NotSignedByPrimus();
        walletOf[circle][p.account] = wallet;
        accountOf[circle][wallet] = p.account;
        emit AccountProven(circle, p.account, wallet);
    }

    /// @dev Same layout as Primus's own kit. "author" is who wrote the gist's newest version, and "committed" is when.
    ///      Both must match the owner and the creation time. An ordinary fork copies the description but keeps the
    ///      old author and time, so it is refused. This is not a complete defence: both values come from the commit,
    ///      which its writer can fake. The app must tell people to write their own gist.
    function _proofHash(uint256 circle, address wallet, GistProof calldata p) private view returns (bytes32) {
        bytes32 request = keccak256(abi.encodePacked("https://api.github.com/gists/", p.gistId, "GET"));
        bytes32 fields = keccak256(
            "account$.owner.idauthor$.history[0].user.idcommitted$.history[0].committed_atcreated$.created_attext$.description"
        );
        string memory id = _decimal(p.account);
        string memory data = string.concat(
            string.concat('{"account":"', id, '","author":"', id, '","committed":"', p.createdAt),
            string.concat('","created":"', p.createdAt, '","text":"', gistText(circle, wallet), '"}')
        );
        return keccak256(
            abi.encodePacked(
                wallet,
                request,
                fields,
                data,
                '[{"op":"REVEAL_STRING","field":"$.owner.id","reveal_id":"account"},'
                '{"op":"REVEAL_STRING","field":"$.history[0].user.id","reveal_id":"author"},'
                '{"op":"REVEAL_STRING","field":"$.history[0].committed_at","reveal_id":"committed"},'
                '{"op":"REVEAL_STRING","field":"$.created_at","reveal_id":"created"},'
                '{"op":"REVEAL_STRING","field":"$.description","reveal_id":"text"}]',
                p.timestampMs,
                '{"algorithmType":"proxytls"}'
            )
        );
    }

    function _recover(bytes32 hash, bytes calldata sig) private pure returns (address) {
        if (sig.length != 65) return address(0);
        bytes32 s = bytes32(sig[32:64]);
        if (uint256(s) > HALF_ORDER) return address(0);
        return ecrecover(hash, uint8(sig[64]), bytes32(sig[0:32]), s);
    }

    /// @dev Only lowercase hex, so the id cannot smuggle another path into the address.
    function _checkGistId(bytes calldata b) private pure {
        if (b.length < 20 || b.length > 40) revert BadGistId();
        for (uint256 i; i < b.length; ++i) {
            bytes1 c = b[i];
            if (!((c >= "0" && c <= "9") || (c >= "a" && c <= "f"))) revert BadGistId();
        }
    }

    /// @dev Exactly the shape 2026-12-26T18:37:49Z, so the time cannot smuggle in other fields.
    function _checkGistTime(bytes calldata b) private pure {
        bytes20 shape = "0000-00-00T00:00:00Z";
        if (b.length != 20) revert BadGistTime();
        for (uint256 i; i < 20; ++i) {
            if (shape[i] == "0" ? (b[i] < "0" || b[i] > "9") : b[i] != shape[i]) revert BadGistTime();
        }
    }

    function _decimal(uint256 value) private pure returns (string memory) {
        uint256 length = 1;
        for (uint256 v = value / 10; v != 0; v /= 10) ++length;
        bytes memory out = new bytes(length);
        for (; length != 0; value /= 10) out[--length] = bytes1(uint8(48 + value % 10));
        return string(out);
    }

    function _hex(address a) private pure returns (string memory) {
        bytes memory out = new bytes(42);
        out[0] = "0";
        out[1] = "x";
        uint160 v = uint160(a);
        for (uint256 i = 41; i > 1; --i) {
            out[i] = HEX[v & 15];
            v >>= 4;
        }
        return string(out);
    }
}

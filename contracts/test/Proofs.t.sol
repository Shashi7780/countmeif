// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Base} from "./Base.sol";
import {Circle} from "../src/Circle.sol";
import {AccountProofs} from "../src/AccountProofs.sol";

contract ProofsTest is Base {
    uint256 id;

    function setUp() public override {
        super.setUp();
        id = open(10, nums(3, 5, 8, 10));
    }

    function refused(P memory p, bytes4 why) internal { _try(0, 0, p, GIST, why); }

    function _try(uint256 asPerson, uint256 claimed, P memory p, string memory gist, bytes4 why) internal {
        AccountProofs.GistProof memory g = AccountProofs.GistProof(account(claimed), gist, p.created, p.ts, sign(p, dataOf(p)));
        act(wallet(asPerson));
        vm.expectRevert(why);
        circle.join(id, g);
    }

    bytes4 constant BAD = AccountProofs.NotSignedByPrimus.selector;

    function test_good_proof_takes_a_seat() public {
        join(id, 0);
        require(circle.walletOf(id, account(0)) == wallet(0));
        eq(circle.accountOf(id, wallet(0)), account(0), "account");
        eq(seats(id).length, 1, "seats");
        require(seats(id)[0].wallet == wallet(0) && seats(id)[0].account == account(0) && !seats(id)[0].answered);
    }

    function test_text_matches_what_people_are_told_to_paste() public view {
        require(keccak256(bytes(circle.gistText(id, wallet(3)))) == keccak256(bytes(good(id, 3).text)));
    }

    function test_wrong_key() public { P memory p = good(id, 0); p.key = 0xBAD; refused(p, BAD); }
    function test_wrong_gist_owner() public { P memory p = good(id, 0); p.owner = vm.toString(account(1)); refused(p, BAD); }
    function test_wrong_wallet_in_text() public { P memory p = good(id, 0); p.text = good(id, 1).text; refused(p, BAD); }
    function test_proof_made_for_another_wallet() public { P memory p = good(id, 0); p.recipient = wallet(1); refused(p, BAD); }
    function test_wrong_website() public { P memory p = good(id, 0); p.url = string.concat("https://evil.example/gists/", GIST); refused(p, BAD); }
    function test_wrong_method() public { P memory p = good(id, 0); p.method = "POST"; refused(p, BAD); }
    function test_request_with_body() public { P memory p = good(id, 0); p.body = "x"; refused(p, BAD); }
    function test_wrong_fields() public { P memory p = good(id, 0); p.fields = "account$.owner.id"; refused(p, BAD); }
    function test_wrong_conditions() public { P memory p = good(id, 0); p.conditions = "[]"; refused(p, BAD); }
    function test_wrong_mode() public { P memory p = good(id, 0); p.extra = '{"algorithmType":"mpctls"}'; refused(p, BAD); }
    function test_extra_text() public { P memory p = good(id, 0); p.text = string.concat(p.text, " "); refused(p, BAD); }

    // A fork keeps the text but also the old author and time.
    function test_fork_with_old_author() public { P memory p = good(id, 0); p.author = vm.toString(account(7)); refused(p, BAD); }
    function test_fork_with_old_time() public { P memory p = good(id, 0); p.committed = "2026-12-26T18:30:00Z"; refused(p, BAD); }

    function test_someone_elses_whole_gist() public {
        P memory p = good(id, 1);
        p.recipient = wallet(0);
        _try(0, 1, p, GIST, BAD);
    }

    function test_copied_by_another_wallet() public { _try(1, 0, good(id, 0), GIST, BAD); }
    function test_another_gist_than_signed() public { _try(0, 0, good(id, 0), "a709f3f32bfabccb17278f28734643dd", BAD); }

    function test_wrong_circle() public {
        P memory p = good(id, 0);
        id = open(10, nums(3, 5, 8, 10));
        refused(p, BAD);
    }

    function test_wrong_contract() public {
        P memory p = good(id, 0);
        circle = new Circle(vm.addr(SIGNER_KEY));
        id = open(10, nums(3, 5, 8, 10));
        refused(p, BAD);
    }

    function test_quotes_in_text_cannot_replace_the_owner() public {
        P memory p = good(id, 0);
        string memory real = good(id, 1).owner;
        p.owner = string.concat(p.owner, '","x":"', real);
        refused(p, BAD);
    }

    function test_age_edges() public {
        P memory p = good(id, 0);
        p.ts = uint64((block.timestamp - 15 minutes) * 1000);
        --p.ts;
        refused(p, AccountProofs.ProofTooOld.selector);
        ++p.ts;
        AccountProofs.GistProof memory g = claim(0, p);
        act(wallet(0));
        circle.join(id, g);
    }

    function test_future_edges() public {
        P memory p = good(id, 0);
        p.ts = uint64((block.timestamp + 2 minutes + 1) * 1000);
        refused(p, AccountProofs.ProofFromFuture.selector);
        --p.ts;
        AccountProofs.GistProof memory g = claim(0, p);
        act(wallet(0));
        circle.join(id, g);
    }

    function test_changed_time() public {
        P memory p = good(id, 0);
        AccountProofs.GistProof memory g = claim(0, p);
        ++g.timestampMs;
        act(wallet(0));
        vm.expectRevert(BAD);
        circle.join(id, g);
    }

    function test_uninvited_account() public { _try(10, 10, good(id, 10), GIST, Circle.NotInvited.selector); }

    function test_same_account_twice() public {
        join(id, 0);
        refused(good(id, 0), AccountProofs.AccountAlreadyUsed.selector);
        P memory p = good(id, 1);
        p.owner = good(id, 0).owner;
        p.author = p.owner;
        _try(1, 0, p, GIST, AccountProofs.AccountAlreadyUsed.selector);
    }

    function test_same_wallet_twice() public {
        join(id, 0);
        P memory p = good(id, 0);
        p.owner = good(id, 1).owner;
        p.author = p.owner;
        _try(0, 1, p, GIST, AccountProofs.WalletAlreadyUsed.selector);
    }

    function test_same_account_in_two_circles() public {
        join(id, 0);
        id = open(10, nums(3, 5, 8, 10));
        join(id, 0);
    }

    function test_join_after_deadline() public {
        vm.warp(deadline(id));
        refused(good(id, 0), Circle.DeadlinePassed.selector);
    }

    function test_join_last_second() public { vm.warp(deadline(id) - 1); join(id, 0); }

    function test_bad_gist_ids() public {
        bytes4 why = AccountProofs.BadGistId.selector;
        _try(0, 0, good(id, 0), "../../users/evil00000000", why);
        _try(0, 0, good(id, 0), "f709f3f32bfabccb172", why);
        _try(0, 0, good(id, 0), "f709f3f32bfabccb17278f28734643ddf709f3f32", why);
        _try(0, 0, good(id, 0), "F709F3F32BFABCCB17278F28734643DD", why);
        _try(0, 0, good(id, 0), "f709f3f32bfabccb17278?per_page=1", why);
    }

    function test_bad_gist_times() public {
        bytes4 why = AccountProofs.BadGistTime.selector;
        string[5] memory bad = ["", "2026-12-26T18:37:49", "2026-12-26 18:37:49Z", "2026-12-2xT18:37:49Z", "2026-12-26T18:37:49Z\""];
        for (uint256 i; i < 5; ++i) { P memory p = good(id, 0); p.created = bad[i]; p.committed = bad[i]; refused(p, why); }
    }

    function test_broken_signatures() public {
        AccountProofs.GistProof memory g = claim(0, good(id, 0));
        bytes memory sig = g.signature;
        (bytes32 r, bytes32 s, uint8 v) = (word(sig, 0), word(sig, 32), uint8(sig[64]));
        bytes[4] memory bad = [
            bytes(""),
            abi.encodePacked(r, s),
            abi.encodePacked(r, bytes32(0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141 - uint256(s)), v == 27 ? uint8(28) : uint8(27)),
            abi.encodePacked(r, s, uint8(0))
        ];
        for (uint256 i; i < 4; ++i) {
            g.signature = bad[i];
            act(wallet(0));
            vm.expectRevert(BAD);
            circle.join(id, g);
        }
    }

    function word(bytes memory b, uint256 spot) private pure returns (bytes32 w) { assembly { w := mload(add(add(b, 32), spot)) } }

    function testFuzz_any_changed_signature_byte(uint256 spot, uint8 flip) public {
        spot %= 65;
        if (flip == 0) flip = 1;
        AccountProofs.GistProof memory g = claim(0, good(id, 0));
        g.signature[spot] = bytes1(uint8(g.signature[spot]) ^ flip);
        act(wallet(0));
        vm.expectRevert(BAD);
        circle.join(id, g);
    }

    function test_no_signer() public {
        vm.expectRevert(AccountProofs.NoSigner.selector);
        new Circle(address(0));
    }

    function test_wrong_chain() public {
        address signer = vm.addr(SIGNER_KEY);
        vm.chainId(56);
        vm.expectRevert(abi.encodeWithSignature("WrongChain(uint256)", 56));
        new Circle(signer);
    }
}

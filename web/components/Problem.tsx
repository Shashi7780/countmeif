import type { Stop } from '@/lib/flow';
import { EXPLORER } from '@/lib/chain';
const proof: Record<string, [string, string]> = {
  missing: ['GitHub does not have that gist.', 'Check the link. If you just made it, wait a few seconds and try again.'],
  text: ['The description is not the text we asked for.', 'Make a new gist and paste the whole text as its description. Editing the old one does not work.'],
  owner: ['This gist belongs to an account that is not on the list.', 'Sign in to GitHub with the invited account and make the gist there.'],
  edited: ['This gist was edited after it was made.', 'Make a new one. Only a gist nobody has changed can be used.'],
  fork: ['This gist is a copy of someone else’s.', 'Write your own new gist. Never fork one that someone sent you.'],
  github: ['GitHub is not answering right now.', 'Nothing is lost. Try again in a minute.'],
  primus: ['Primus could not make the proof.', 'We do not know why. Your gist is fine. Try again.'],
  busy: ['Too many proofs are being made right now.', 'Try again in a minute.'],
  limit: ['Too many tries from here.', 'Wait ten minutes, then try again.'],
  chain: ['We could not read BNB Testnet.', 'Try again in a minute.'],
  setup: ['This copy of the app is not set up to make proofs.', 'Its owner needs to add the Primus keys.'],
};
const refused: Record<string, [string, string]> = {
  ProofTooOld: ['The proof is older than 15 minutes.', 'Make a fresh one. Your gist can stay.'],
  AccountAlreadyUsed: ['This GitHub account already has a seat here.', 'Use the wallet that took it.'],
  WalletAlreadyUsed: ['This wallet already has a seat here, for another account.', 'Use a different wallet.'],
  NotSignedByPrimus: ['The contract did not accept the proof.', 'Try again with a new gist.'],
  NotInvited: ['This account is not on the list.', 'Only invited accounts can answer.'],
  WrongPhase: ['Someone else already did this step.', 'Reload to see where the count is.'],
};
/** What happened, why if we know it, and what to do next. */
export function explain(e: Stop): [string, string] {
  switch (e.why) {
    case 'rejected': return ['You cancelled in the wallet.', 'Nothing was sent. You can try again.'];
    case 'funds': return ['Not enough test BNB in this wallet.', 'Get some for free from the BNB Testnet faucet, then try again.'];
    case 'unknown': return !/^0x/.test(e.detail) ? ['Your wallet did not tell us if this was sent.', 'Look at the activity in your wallet first. If nothing is there, try again.'] : ['We do not know yet if this went through.', 'It may still arrive. Check again before you send anything new.'];
    case 'closed': return ['Answers closed while you were here.', 'Nothing more can be sent to this circle.'];
    case 'primus': return e.detail === 'rejected' ? ['Primus did not accept the encrypted answer.', 'Nothing was counted. Please choose and send again.'] : ['Primus has not answered yet.', 'Nothing is lost. Try again to carry on from here.'];
    case 'key': return ['The encryption key could not be loaded.', 'It is 17.9 MB and comes from Primus. Check your connection and try again.'];
    case 'threads': return ['This browser cannot encrypt here.', 'It blocks something the encryption needs. Try a current Chrome, Edge or Firefox.'];
    case 'encrypt': return ['The encryption did not finish on this device.', 'Nothing was sent. Try again, or use a faster device.'];
    case 'proof': return proof[e.detail] ?? ['Our server did not answer.', 'Nothing is lost. Try again in a minute.'];
    case 'refused': return refused[e.detail] ?? ['BNB Testnet did not accept this.', 'Nothing changed. Reload the page to see the current state, then try again.'];
    default: return ['We could not reach BNB Testnet.', 'Nothing was sent. Try again in a minute.'];
  }
}
export function Problem({ stop, retry, label = 'Try again' }: { stop: Stop | null; retry?: () => void; label?: string }) {
  if (!stop) return <div role="alert" className="none" />;
  const [what, next] = explain(stop);
  return (
    <div role="alert" className="problem stack">
      <p><b>{what}</b> {next}</p>
      {stop.why === 'funds' && <a className="tap" href="https://www.bnbchain.org/en/testnet-faucet" target="_blank" rel="noreferrer">Open the faucet (new tab)</a>}
      {stop.why === 'unknown' && /^0x/.test(stop.detail) && <a className="tap" href={`${EXPLORER}/tx/${stop.detail}`} target="_blank" rel="noreferrer">See the transaction (new tab)</a>}
      {retry && <button className="quiet" onClick={retry}>{stop.why === 'unknown' ? 'Check again' : label}</button>}
    </div>
  );
}

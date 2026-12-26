import Link from 'next/link';
import { Demo } from '@/components/Demo';
export default function Home() {
  return (<>
    <div className="wrap stack big" style={{ paddingBlock: '1rem 3.5rem' }}>
      <h1 style={{ maxWidth: '26ch' }}><span style={{ display: 'block' }}>Say yes only if enough others do.</span> <span style={{ display: 'block' }}>Nobody sees your number.</span></h1>
      <p style={{ fontSize: '1.25rem' }}>Everyone wants to move, and nobody wants to go first. Here each person says in secret how many people it would take. If enough people agree, their names appear together. If not, nobody finds out who was willing.</p>
      <div className="row"><a className="button" href="#try">Try it without a wallet</a><Link className="button quiet" href="/create">Create a circle</Link></div>
    </div>
    <Demo />
    <div className="wrap stack" style={{ paddingTop: '2.5rem' }}>
      <h2>See finished test circles</h2>
      <p>Made-up people, but real encryption by Primus on BNB Testnet. Your browser can check both results.</p>
      <div className="row"><Link className="button quiet" href="/c/test-formed">One where a group formed</Link><Link className="button quiet" href="/c/test-not-enough">One where it did not</Link></div>
    </div>
    <div className="wrap more" id="how">
      <section><h2>How it works</h2><ol className="plain" style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '.6rem' }}>
        <li>Someone writes a statement and invites a fixed list of GitHub accounts.</li>
        <li>Each person proves the account is theirs. Primus checks it with GitHub. You never give a password.</li>
        <li>Each person picks an answer, such as “count me in if at least 5 of us are in”, or “no”. It is encrypted on their own device.</li>
        <li>After the deadline, the largest group that suits everyone in it is found while the answers stay encrypted. Its names appear together.</li>
      </ol></section>
      <section className="stack"><div><h2>What people can see</h2><p>Who was invited and who answered are public. Answers are not. If nothing forms, the page says only “Not enough this time”.</p></div>
        <div><h2>When not to use it</h2><p>Do not use it to report abuse, or where people could be punished for taking part. Answering at all is visible.</p></div>
        <Link className="tap" href="/limits">What this does not prove</Link></section>
    </div>
  </>);
}

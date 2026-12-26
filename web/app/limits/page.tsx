import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata = { title: 'What this does not prove' };
export default function Limits() {
  return (
    <div className="wrap narrow stack big">
      <h1 className="calm">What this does not prove</h1>
      <section className="stack"><h2>What a result does show</h2><ul className="plain">
        <li>Each person in the group had a wallet whose owner could post from that GitHub account at the time.</li>
        <li>The group came from the encrypted answers, under the public rule in the contract.</li></ul></section>
      <section className="stack"><h2>What it does not show</h2><ul className="plain">
        <li>That a GitHub account is one real person.</li><li>That people meant their answer, or will do what the statement says.</li>
        <li>That the list was fair. Whoever made it can invite friends to make up the numbers. Read the list before you answer.</li></ul></section>
      <section className="stack"><h2>What can be worked out</h2><ul className="plain">
        <li>Everyone can see who was invited and who answered. Answering at all can be a signal.</li>
        <li>When a group forms, its size and the missing names say something. If everyone invited answered and exactly one of them is missing, everyone can tell that this person said no.</li>
        <li>In a small group, people can guess more. People who compare their own answers can too.</li>
        <li>Asking the same people again with a slightly different list can give things away by comparison.</li>
        <li>The link between a GitHub account and a wallet is public forever. Use a new wallet if that matters to you.</li></ul></section>
      <section className="stack"><h2>Who you rely on</h2><ul className="plain">
        <li>Primus. One key signs the account proofs, and its machines and key holders keep the answers private. Enough of them working together could read the answers.</li>
        <li>Primus being up. If it is down when answers close, an answer that is still on its way is not counted. Whoever makes a circle should leave plenty of time.</li>
        <li>The website you use. A dishonest copy of this page could read your answer before it is encrypted.</li>
        <li>GitHub, for saying who wrote a gist. The time and author of a gist can be faked by its writer, so never paste a text that someone else sent you. It could give your seat to them.</li></ul></section>
      <p className="box">This is a project on BNB Testnet. It is not audited and not legally binding. It is not affiliated with Primus Labs or GitHub.</p>
      <Link className="tap" href="/">Back to the start</Link>
    </div>
  );
}

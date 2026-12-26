'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatEther } from 'ethers';
import { CIRCLE, stateOf, type Circle, type Seat } from '@/lib/chain';
import { KEY_MB, Stop, answerFee, askProof, primusSilentSince, deliver, handIn, join, loadKey, mined, openMine, saved, type Signer } from '@/lib/flow';
import { gistId, gistText, judgeGist } from '@/lib/gist';
import { useNames } from '@/lib/names';
import { NO } from '@/lib/rule';
import { left, short, when } from '@/lib/words';
import { NoCircle } from './Shell';
import { NeedWallet, useWallet } from './Wallet';
import { Problem } from './Problem';
import { useCircle } from './useCircle';

const asStop = (e: unknown) => (e instanceof Stop ? e : new Stop('chain'));
export function AnswerView({ id }: { id: string }) {
  const { circle, failed, now, reload } = useCircle(id), { signer } = useWallet();
  const c = circle ?? null;
  if (!c) return <NoCircle id={id} state={circle === null ? 'missing' : failed ? 'failed' : 'loading'} retry={reload} />;
  const open = stateOf(c, now) === 'open', seat = signer && c.seats.find(s => s.wallet === signer.address);
  return (
    <div className="wrap narrow stack big">
      <div className="stack"><Link className="tap" href={`/c/${id}`}>Back to the circle</Link><p className="statement box" style={{ fontWeight: 700 }}>{c.statement}</p>{open && <p className="soft">{left(c.deadline - now)}</p>}</div>
      {!open ? <div className="stack"><h1 className="calm">Answers are closed</h1><p>Nothing more can be sent to this circle.</p><Link className="button" href={`/c/${id}`}>See the circle</Link></div>
        : !signer ? <div className="stack"><h1 className="calm">Connect a wallet to answer</h1><NeedWallet why="Your answer is sent from a wallet. The link between your GitHub account and this wallet is public forever, so a new wallet is a good idea."><></></NeedWallet></div>
        : !seat ? <Prove key={signer.address} c={c} signer={signer} reload={reload} />
        : <Choose key={signer.address} c={c} signer={signer} seat={seat} reload={reload} />}
    </div>
  );
}

function Prove({ c, signer, reload }: { c: Circle; signer: Signer; reload(): Promise<void> }) {
  const [link, setLink] = useState(''), [bad, setBad] = useState(''), [note, setNote] = useState(''), [stop, setStop] = useState<Stop | null>(null), [copied, setCopied] = useState(''), [pending, setPending] = useState(() => !!saved.get(c.id, signer.address, 'join'));
  const text = gistText(CIRCLE, c.id, signer.address), cut = text.lastIndexOf(':') + 1;
  const resume = async () => {
    const h = saved.get(c.id, signer.address, 'join'); if (!h) return;
    setStop(null); setNote('Waiting for BNB Testnet');
    try { await mined(h); saved.drop(c.id, signer.address, 'join'); await reload(); } catch (e) { const s = asStop(e); if (s.why === 'refused') saved.drop(c.id, signer.address, 'join'); setStop(s); } finally { setNote(''); setPending(!!saved.get(c.id, signer.address, 'join')); }
  };
  const go = async () => {
    setStop(null); const g = gistId(link);
    if (!g) { setBad(link.trim() ? 'This is not a gist link. It looks like https://gist.github.com/your-name/ followed by letters and digits.' : 'Paste the link of your gist first.'); return; }
    setBad('');
    try {
      setNote('Reading your gist from GitHub');
      const r = await fetch(`https://api.github.com/gists/${g}`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store', credentials: 'omit' }).catch(() => null);
      if (r?.status === 404) throw new Stop('proof', 'missing');
      if (r?.ok) { const j = judgeGist(await r.json(), text, c.invited); if (!j.ok) throw new Stop('proof', j.why); }
      setNote('Primus is asking GitHub. Usually 7 to 9 seconds, once it took 32.');
      const p = await askProof(c.id, signer.address, g);
      setNote('Confirm in your wallet: take your seat');
      await join(signer, c.id, p); await reload();
    } catch (e) { setStop(asStop(e)); } finally { setNote(''); setPending(!!saved.get(c.id, signer.address, 'join')); }
  };
  return (
    <div className="stack big">
      <div className="stack"><p className="soft">Step 1 of 2</p><h1 className="calm">Prove your GitHub account</h1><p>Make a public note on GitHub, called a gist, that names this circle and your wallet. We never ask for a password.</p></div>
      <div className="careful"><p><b>Write your own gist.</b> Use only the text on this page. If someone sends you a text to paste or a gist to copy, it could give your seat to them.</p></div>
      <section className="stack"><h2>1. Copy this text</h2><p>The marked end is your wallet, {short(signer.address)}. Check that it is yours.</p>
        <code className="copy" id="gist-text">{text.slice(0, cut)}<mark>{text.slice(cut)}</mark></code>
        <button className="quiet" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied('Copied.'), () => setCopied('Copying is blocked here. Select the text and copy it yourself.'))}>Copy the text</button><p role="status" className="none">{copied}</p></section>
      <section className="stack"><h2>2. Make the gist</h2><p>Paste the text as the <b>description</b>, the first box on the page. Type any word in the big box below it. Then save it. Do not edit it afterwards.</p>
        <a className="button quiet" href="https://gist.github.com/" target="_blank" rel="noreferrer">Open GitHub gists (new tab)</a></section>
      <section className="stack"><h2>3. Paste its link</h2>
        <div className="field"><label htmlFor="link">Link of your gist</label><span className="hint" id="link-hint">For example https://gist.github.com/your-name/1a2b3c…</span>
          <input id="link" type="text" inputMode="url" autoComplete="off" spellCheck={false} value={link} aria-invalid={!!bad} aria-describedby={bad ? 'link-hint link-bad' : 'link-hint'} onChange={e => { setLink(e.target.value); if (bad && gistId(e.target.value)) setBad(''); }} />{bad && <p id="link-bad" className="problem">{bad}</p>}</div>
        <p>This makes public, forever: your GitHub account is linked to wallet {short(signer.address)}, and it took a seat here. If you do not want that link, use a new wallet. This is the last moment to change it.</p>
        {note ? <p role="status" className="progress">{note}</p> : pending ? <><p role="status">Your seat was sent, but we have not seen it arrive yet.</p><button onClick={resume}>Check again</button></> : <button onClick={go}>Prove my account</button>}
        <Problem stop={note ? null : stop} /></section>
    </div>
  );
}

function Choose({ c, signer, seat, reload }: { c: Circle; signer: Signer; seat: Seat; reload(): Promise<void> }) {
  const name = useNames([seat.account]);
  const half = () => !!(saved.get(c.id, signer.address, 'sealed') || saved.get(c.id, signer.address, 'answer'));
  // The pick lives only here, in memory, and only until it is encrypted.
  const [pick, setPick] = useState<number | null>(null), [review, setReview] = useState(false), [missing, setMissing] = useState(false), [note, setNote] = useState(''), [stop, setStop] = useState<Stop | null>(null);
  const [pending, setPending] = useState(half), [sent, setSent] = useState(false), [changing, setChanging] = useState(false), [mb, setMb] = useState(0), [ready, setReady] = useState(false), [keyBad, setKeyBad] = useState(false), [fee, setFee] = useState<string>('');
  const [mine, setMine] = useState<number | null>(null), top = useRef<HTMLHeadingElement>(null);
  const showForm = (!seat.answered || changing) && !sent;
  const getKey = () => { setKeyBad(false); loadKey(setMb).then(() => setReady(true), () => setKeyBad(true)); };
  useEffect(() => { if (showForm) getKey(); }, [showForm]);
  useEffect(() => { if (showForm) answerFee(c.id, signer.address).then(f => setFee(Number(formatEther(f)).toFixed(5)), () => {}); }, [showForm, c.id, signer.address]);
  const [silent, setSilent] = useState<number | null>(null);
  useEffect(() => { const look = () => primusSilentSince().then(setSilent, () => {}); look(); const t = setInterval(look, 30000); return () => clearInterval(t); }, []);
  const Silent = () => <div role="status" className={silent ? 'careful' : 'none'}>{!!silent && <p><b>Primus is not answering right now.</b> Requests made since {when(silent).date} have had no answer. If you send now, your answer may get stuck and cost a fee. It is safer to wait.</p>}{silent === 0 && <p className="soft">Nobody has used Primus on this network in the last 50 minutes, so we cannot tell if it is answering.</p>}</div>;
  useEffect(() => { if (review || sent) top.current?.focus(); }, [review, sent]);
  const finish = async () => { await deliver(signer, c.id, setNote); setSent(true); setChanging(false); setReview(false); await reload(); };
  const run = async (f: () => Promise<void>) => { setStop(null); setMine(null); try { await f(); } catch (e) { setStop(asStop(e)); } finally { setNote(''); setPending(half()); } };
  const send = () => run(async () => { if (pick === null) return; await handIn(signer, c.id, pick, setNote); setPick(null); setReview(false); setPending(true); await finish(); });
  const all = c.invited.length, label = (n: number) => n === NO ? 'No' : n === all ? `Count me in if all ${all} of us are in` : `Count me in if at least ${n} of us are in`;

  if (pending && !note) return (
    <div className="stack"><h1 className="calm">Your answer is encrypted, but not in the circle yet</h1><p>The first of two steps was sent. You do not need to choose again.</p>
      <Silent />
      <Problem stop={stop} />
      <button onClick={() => run(finish)}>{stop?.why === 'unknown' ? 'Check again' : 'Finish sending'}</button>
      {stop && stop.why !== 'unknown' && !saved.get(c.id, signer.address, 'answer') && <><p>If this keeps happening, you can leave this one and choose again. Only an answer that reaches the circle counts.</p>
        <button className="quiet" onClick={() => { saved.drop(c.id, signer.address, 'sealed'); setPending(false); setStop(null); if (seat.answered) setChanging(true); }}>Choose and send again</button></>}</div>);
  if (note && pending) return <div className="stack"><h1 className="calm">Sending your hidden answer</h1><p role="status" className="progress">{note}</p><p>You can leave. If you do, come back to this page with the same wallet to finish.</p></div>;
  if (!showForm) return (
    <div className="stack big">
      <div className="stack"><h1 className="calm" ref={top} tabIndex={-1}>Your answer is in</h1><p>{name(seat.account)} is shown as “Answered”. Nobody can see what you chose, and this page has forgotten it.</p><Link className="button" href={`/c/${c.id}`}>See the circle</Link></div>
      <section className="stack"><h2>Change your answer</h2><p>You can replace it until answers close. Others see the new transaction, but not what changed.</p><button className="quiet" onClick={() => { setSent(false); setChanging(true); setMine(null); setStop(null); }}>Choose again</button></section>
      <section className="stack"><h2>Open your answer</h2><p>Only this wallet can. It costs a small network fee in test BNB. People near you can see your screen.</p>
        {note ? <p role="status" className="progress">{note}</p> : mine !== null ? <div role="status" className="box stack"><p><b>Your answer: {label(mine)}</b></p><button className="quiet" onClick={() => setMine(null)}>Hide it</button></div> : <button className="quiet" onClick={() => run(async () => setMine(await openMine(signer, c.id, setNote)))}>Open my answer</button>}
        <Problem stop={note ? null : stop} /></section>
    </div>);
  if (!review) return (
    <form className="stack big" onSubmit={e => { e.preventDefault(); if (pick === null) { setMissing(true); return; } setReview(true); }}>
      <div className="stack"><p className="soft">{seat.answered ? 'Changing your answer' : 'Step 2 of 2'}</p><h1 className="calm">Choose your hidden answer</h1><p>You are here as {name(seat.account)}. The number counts everyone in the group, you included.</p></div>
      <fieldset aria-describedby={missing && pick === null ? 'pick-missing' : undefined}><legend>Your answer</legend>
        <div className="choices">{[...c.numbers, NO].map(n => <label className="choice" key={n}><input type="radio" name="answer" checked={pick === n} onChange={() => { setPick(n); setMissing(false); }} /><span><b>{label(n)}</b>{n === NO ? 'You will not be named as part of any group.' : n === all ? 'You are named only if everyone invited is in.' : `You are named only if ${n} or more people are in.`}</span></label>)}</div>
        {missing && pick === null && <p id="pick-missing" className="problem" role="alert" style={{ marginTop: '.8rem' }}>Choose one of these first. “No” is an answer too.</p>}</fieldset>
      <div className="stack"><Silent /><KeyLine /><div className="row"><button type="submit">Review before sending</button>{changing && <button type="button" className="quiet" onClick={() => { setPick(null); setChanging(false); }}>Keep my old answer</button>}</div></div>
    </form>);
  function KeyLine() { return keyBad ? <div role="alert" className="problem stack"><p><b>The encryption key could not be loaded.</b> It comes from Primus. Check your connection.</p><button type="button" className="quiet" onClick={getKey}>Load it again</button></div>
    : ready ? <p className="soft">This device is ready to encrypt.</p> : <p className="soft">Getting Primus’s encryption key, once per browser: {Math.min(mb, KEY_MB).toFixed(1)} of {KEY_MB} MB. You can choose meanwhile.</p>; }
  return (
    <div className="stack big">
      <h1 className="calm" ref={top} tabIndex={-1}>Before you send</h1>
      <div className="box"><p><b>Your answer</b></p><p>{label(pick!)}</p>{!note && <button className="link" onClick={() => setReview(false)}>Change it</button>}</div>
      <section className="stack"><h2>Public, forever</h2><ul className="plain"><li>{name(seat.account)} is linked to wallet {short(signer.address)}.</li><li>You answered, and when.</li>{pick !== NO && <li>If a group forms and your condition is met, your name is shown in it.</li>}</ul></section>
      <section className="stack"><h2>Hidden</h2><ul className="plain"><li>Your answer. It is encrypted on this device before it leaves.</li></ul></section>
      <section className="stack"><h2>What people may work out</h2><p>If a group forms and you are not in it, people see that you are missing. Usually they cannot tell whether you said no or wanted more people. <b>If everyone invited answers and only you are missing, they can tell you said no.</b></p></section>
      <div className="stack"><Silent /><p>Two wallet confirmations, about 15 seconds. Costs about 0.001 test BNB{fee && `, of which ${fee} is Primus’s fee`}.</p>
        {note ? <p role="status" className="progress">{note}{note.startsWith('Getting') && !ready ? `: ${Math.min(mb, KEY_MB).toFixed(1)} of ${KEY_MB} MB` : ''}</p> : <button onClick={send}>Send my hidden answer</button>}
        <Problem stop={note ? null : stop} /></div>
    </div>);
}

'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { EXPLORER, stateOf } from '@/lib/chain';
import type { Result } from '@/lib/check';
import { useNames } from '@/lib/names';
import { NoCircle } from './Shell';
import { useCircle } from './useCircle';
const MARK = { pass: '✓ Passed', fail: '✕ Failed', cannot: '? Not checked' };
function Row({ title, r }: { title: string; r?: Result }) {
  return <li className={r?.state ?? ''}><span className="mark">{r ? MARK[r.state] : 'Checking…'}</span><span><b>{title}</b>{r && <><br />{r.text} {r.tx && <a href={`${EXPLORER}/tx/${r.tx}`} target="_blank" rel="noreferrer" aria-label={`See the transaction for: ${title} (new tab)`}>See the transaction</a>}</>}</span></li>;
}
export function CheckView({ id }: { id: string }) {
  const { circle, failed, now, reload } = useCircle(id, 3_600_000), name = useNames(circle?.invited ?? [], circle?.test);
  const [acc, setAcc] = useState<Record<string, Result>>({}), [res, setRes] = useState<{ opened: Result; names: Result; rule: Result } | null>(null), [running, setRunning] = useState(false), [searched, setSearched] = useState(0), [started, setStarted] = useState(false);
  const state = circle ? stateOf(circle, now) : null, done = state === 'formed' || state === 'not-enough';
  const run = useCallback(async () => {
    if (!circle) return; setAcc({}); setRes(null); setRunning(true); setStarted(true); setSearched(0);
    const no: Result = { state: 'cannot', text: 'BNB Testnet did not answer. Try again.' }, k = await import('@/lib/check');
    await Promise.all([
      k.checkAccounts(circle, i => `account ${i}`, (a, r) => setAcc(x => ({ ...x, [a]: r })), setSearched).catch(() => setAcc(x => ({ ...Object.fromEntries(circle.seats.map(s => [s.account, no])), ...x }))),
      done ? k.checkResult(circle).then(setRes, () => setRes({ opened: no, names: no, rule: no })) : null,
    ]);
    setRunning(false);
  }, [circle, done]);
  useEffect(() => { run(); }, [run]);
  if (!circle) return <NoCircle id={id} state={circle === null ? 'missing' : failed ? 'failed' : 'loading'} retry={reload} />;
  const all = [...Object.values(acc), ...(res ? Object.values(res) : [])], bad = all.filter(r => r.state === 'fail').length, good = all.filter(r => r.state === 'pass').length;
  const total = circle.seats.length + (done ? 3 : 0);
  return (
    <div className="wrap narrow stack big">
      <div className="stack"><Link className="tap" href={`/c/${id}`}>Back to the circle</Link><h1 className="calm">{done ? 'Check this result' : 'Check the account proofs'}</h1><p className="statement box"><b>{circle.statement}</b></p>{circle.test && <p><b>Test circle with made-up people.</b> The account proofs below are stand-ins signed by our own key. The result was signed by Primus.</p>}<p>Your own browser does these checks, from what is stored on BNB Testnet. You need no wallet, and you do not have to trust this website’s server.</p>
        <p role="status" className="box"><b>{!total ? 'Nobody has proven an account yet, so there is nothing to check.' : bad ? `${bad} of ${total} checks failed. Do not rely on this circle.` : good === total ? `All ${total} checks passed.` : running || !started ? `Checked ${all.length} of ${total}.` : `${good} of ${total} passed. ${total - good} could not be checked, which is not a failure.`}</b>{running && searched > 7000 && <> Searching older records, about {Math.max(1, Math.round(searched * 0.45 / 3600))} h back so far. Free servers are slow for this: about 10 seconds for each hour.</>}</p></div>
      {done && <section className="stack"><h2>The result</h2><ul className="checks"><Row title={state === 'formed' ? 'A group formed' : 'No group formed'} r={res?.opened} /><Row title="The names" r={res?.names} /><Row title="Everyone’s condition is met" r={res?.rule} /></ul></section>}
      {circle.seats.length > 0 && <section className="stack"><h2>The accounts</h2><ul className="checks">{circle.seats.map(s => <Row key={s.account} title={name(s.account)} r={acc[s.account]} />)}</ul></section>}
      {!running && total > 0 && <button className="quiet" onClick={run}>Run the checks again</button>}
      <section className="stack"><h2>What these checks cannot show</h2><p>The answers stay encrypted, so nobody can redo the count itself. For that you rely on the <a href={`${EXPLORER}/address/${circle.at}`} target="_blank" rel="noreferrer">public contract</a> and on Primus.</p><Link className="tap" href="/limits">What this does not prove</Link></section>
    </div>
  );
}

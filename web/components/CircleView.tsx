'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { EXPLORER, stateOf, type Circle, type State } from '@/lib/chain';
import { useNames } from '@/lib/names';
import { whatMissingTells } from '@/lib/rule';
import { left, list, short, when } from '@/lib/words';
import { Stop, countNext, saved } from '@/lib/flow';
import { Hall } from './Hall';
import { NoCircle } from './Shell';
import { NeedWallet, useWallet } from './Wallet';
import { Problem } from './Problem';
import { useCircle } from './useCircle';

export const choices = (n: number[]) => `${[...n.slice(0, -1).map(x => `at least ${x}`), `all ${n.at(-1)}`].join(', ')} or no`;
export function CircleView({ id }: { id: string }) {
  const { circle, failed, now, reload } = useCircle(id);
  const seen = useRef<State | null>(null), [fresh, setFresh] = useState(false);
  const c = circle ?? null, state = c ? stateOf(c, now) : null;
  useEffect(() => { if (state) { setFresh(state === 'formed'); seen.current = state; } }, [state]);
  const name = useNames(c?.invited ?? [], c?.test), { address } = useWallet();
  if (!c || !state) return <NoCircle id={id} state={circle === null ? 'missing' : failed ? 'failed' : 'loading'} retry={reload} />;
  const seatOf = new Map(c.seats.map(s => [s.account, s])), answered = c.seats.filter(s => s.answered), mine = c.seats.find(s => s.wallet === address);
  const members = c.seats.filter(s => s.isMember), missing = answered.filter(s => !s.isMember), done = state === 'formed' || state === 'not-enough';
  const w = when(c.deadline), tells = whatMissingTells(c.invited.length, answered.length, members.length);
  const title = state === 'formed' ? `${members.length} people are in` : state === 'not-enough' ? 'Not enough this time' : `${answered.length} of ${c.invited.length} ${state === 'open' ? 'have answered' : 'answered'}`;
  const sub = state === 'formed' ? 'They all appeared at the same time. No name was shown before the others.' : state === 'not-enough' ? 'No group formed. There is no count here, and no hint of how close it was.' : state === 'open' ? 'Nobody can see how.' : 'Nobody can see how. There is no result yet.';
  const word = (a: string) => { const s = seatOf.get(a); if (state === 'formed' && s?.isMember) return 'In'; if (s?.answered) return state === 'formed' ? 'Answered, not in this group' : 'Answered'; return s ? 'Account proven, not answered' : done ? 'Did not answer' : 'Not answered'; };
  const note = state === 'formed' ? (tells === 'nobody' ? 'Everyone who answered is in.' : tells === 'said-no' ? `${name(missing[0].account)} answered but is not in this group. Everyone else invited is, so this person said no.` : missing.length === 1 ? `${name(missing[0].account)} answered but is not in this group. This person said no, or wanted more people than answered.` : `${list(missing.map(s => name(s.account)))} answered but are not in this group. Each of them said no, or wanted more people than this.`)
    : state === 'not-enough' ? 'Asking the same people again with a slightly different list can give things away by comparison.'
    : state === 'open' ? 'Everyone can see who was invited and who answered. If everyone invited answers and you are the only one not in the group, people can tell you said no.' : 'Nothing is lost while a circle waits to be counted.';
  return (
    <div className={done ? 'result-first' : ''}>
      <div className="wrap top">
        <div>{c.test && <p className="box" style={{ marginBottom: '1.25rem' }}><b>Test circle with made-up people.</b> No real GitHub accounts. The answers were really encrypted, counted and opened by Primus on BNB Testnet.</p>}<h1 className={`statement${c.statement.length > 140 ? ' long' : ''}`}>{c.statement}</h1><p className="by">Created by wallet <a href={`${EXPLORER}/address/${c.organiser}`} target="_blank" rel="noreferrer">{short(c.organiser)}</a>. The text can never be edited.</p></div>
        <div className="act">
          {state === 'open' && !mine && <p className="lead">On this list? Prove your GitHub account to answer.</p>}
          {state === 'open' && mine && <p className="lead">{mine.answered ? 'Your answer is in. Only you can open it.' : `You are here as ${name(mine.account)}.`}</p>}
          <p>{state === 'open' ? 'Answers close' : 'Answers closed'}</p><p className="t">{w.date}</p><p className="soft">{w.zone}</p>
          {state === 'open' && <p className="soft">{left(c.deadline - now)}</p>}
          {failed && <p role="status" className="soft">BNB Testnet is not answering. This page may be out of date.</p>}
          {state === 'open' && <Link className="button" href={`/c/${id}/answer`}>{!mine ? 'Prove your GitHub account' : mine.answered ? 'Change or open your answer' : 'Choose your hidden answer'}</Link>}
          {(state === 'closed' || state === 'counting') && <Count c={c} reload={reload} />}
          {done && <Link className="button" href={`/c/${id}/check`}>Check this result</Link>}
          <Link className="tap" href="/limits">{done ? 'What this does not prove' : 'What becomes public?'}</Link>
        </div>
      </div>
      <Hall reveal={fresh} title={title} sub={sub} note={note} seats={c.invited.map(a => ({ key: a, name: name(a), state: word(a), isIn: state === 'formed' && !!seatOf.get(a)?.isMember }))} />
      <div className="wrap more">
        <section><h2>How this works</h2><p>People could choose {choices(c.numbers)}. After answers close, the largest group whose conditions are all met appears together. If there is none, no one is named.</p>
          {!done && <p style={{ marginTop: '.75rem' }}><Link className="tap" href={`/c/${id}/check`}>Check the account proofs so far</Link></p>}</section>
        <section><h2>Not for everything</h2><p>Everyone can see who answered. Do not use this to report abuse, or where people could be punished for taking part.</p><p style={{ marginTop: '.75rem' }}><a className="tap" href={`${EXPLORER}/address/${c.at}`} target="_blank" rel="noreferrer">See the contract (new tab)</a></p></section>
      </div>
    </div>
  );
}

const STEPS = [['open', 'Count under encryption'], ['level', 'Open whether a group formed'], ['members', 'Open who is in it, all together']] as const;
function Count({ c, reload }: { c: Circle; reload(): Promise<void> }) {
  const { signer } = useWallet(), [note, setNote] = useState(''), [stop, setStop] = useState<Stop | null>(null), [asked, ask] = useState(false);
  const at = c.phase, waiting = !!signer && !!saved.get(c.id, signer.address, at);
  const run = async () => {
    if (!signer) return; setStop(null);
    try { for (;;) { const r = await countNext(signer, c.id, setNote); await reload(); if (r === 'done') break; } }
    catch (e) { setStop(e instanceof Stop ? e : new Stop('chain')); await reload(); } finally { setNote(''); }
  };
  return (
    <div className="stack" style={{ marginTop: '1.1rem', width: '100%' }}>
      <h2 style={{ fontSize: '1.35rem' }}>{at === 'open' ? 'Not counted yet' : 'Counting'}</h2>
      <p>{at === 'open' ? 'Anyone can count the answers. No one gets to see them.' : 'The count has started and is not finished. This is not a result.'}</p>
      <ol style={{ margin: 0, paddingLeft: '1.2rem' }}>{STEPS.map(([k, t], i) => { const n = STEPS.findIndex(s => s[0] === at); return <li key={k} aria-current={i === n ? 'step' : undefined}>{i < n ? <>{t}: <b>done</b></> : i === n ? <b>{t}: next</b> : k === 'members' ? `${t}, only if one formed` : t}</li>; })}</ol>
      {note ? <p role="status" className="progress">{note}</p> : stop ? <Problem stop={stop} retry={run} />
        : asked || signer ? <NeedWallet why="Counting costs a small fee in test BNB, so it needs a wallet. Any wallet works. You do not have to be on the list."><button onClick={run}>{waiting ? 'Carry on counting' : at === 'open' ? 'Count the answers' : 'Do the next step'}</button><p className="soft">Between 1 and 5 wallet confirmations, about half a minute in all. Costs about 0.002 to 0.004 test BNB.</p></NeedWallet>
        : <button onClick={() => ask(true)}>{at === 'open' ? 'Count the answers' : 'Do the next step'}</button>}
    </div>
  );
}

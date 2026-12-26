'use client';
import { useState } from 'react';
import { MADE_UP } from '@/lib/chain';
import { NO, largestGroup } from '@/lib/rule';
import { Hall } from './Hall';
const PEOPLE = MADE_UP, NUMBERS = [3, 5, 8, 10], START = [3, 5, 5, 5, 8, 8, 8, 8, 10, NO];
export function Demo() {
  const [answers, set] = useState(START), [open, setOpen] = useState(false);
  const { level, members } = largestGroup(answers, NUMBERS), size = members.filter(Boolean).length;
  const change = (i: number, v: number) => { set(a => a.map((x, k) => k === i ? v : x)); setOpen(false); };
  return (
    <div style={{ display: 'grid', gap: '2.25rem', gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="wrap stack">
        <h2 id="try">Try it</h2>
        <p><b>Demo with made-up people.</b> You can see every number here. In a real circle nobody can.</p>
        <p>Set each person’s hidden answer. “At least 8” means 8 people in total, including that person.</p>
        <ul className="demo-people" style={{ width: '100%' }}>
          {PEOPLE.map((p, i) => <li key={p}><label>{p}<select value={answers[i]} onChange={e => change(i, Number(e.target.value))}>{NUMBERS.map(n => <option key={n} value={n}>{n === 10 ? 'All 10' : `At least ${n}`}</option>)}<option value={NO}>No</option></select></label></li>)}
        </ul>
        <div className="row"><button onClick={() => setOpen(true)}>Close the answers</button><button className="quiet" onClick={() => { set(START); setOpen(false); }}>Start again</button></div>
      </div>
      <Hall level="h3" key={String(open) + answers.join()} reveal={open} focus={open}
        title={!open ? '10 of 10 have answered' : level ? `${size} people are in` : 'Not enough this time'}
        sub={!open ? 'Nobody can see how.' : level ? 'They all appeared at the same time. No name was shown before the others.' : 'No group formed. There is no count here, and no hint of how close it was.'}
        seats={PEOPLE.map((p, i) => ({ key: p, name: p, isIn: open && members[i], state: open && level ? (members[i] ? 'In' : 'Answered, not in this group') : 'Answered' }))}
        note={open && !level ? 'Demo. In a real circle, nothing more than this is ever opened.' : open ? 'Demo. Change one person who picked 8 to “No”, then close the answers again.' : 'Demo. Before the answers close, every chair looks the same.'} />
    </div>
  );
}

'use client';
import { useEffect, useRef } from 'react';
export type HallSeat = { key: string; name: string; state: string; isIn?: boolean };
const Chair = () => (
  <svg viewBox="0 0 100 132" aria-hidden="true" focusable="false">
    <rect x="24" y="30" width="52" height="42" rx="12" fill="#C9DCCB" stroke="#5F8A70" strokeWidth="3" /><path d="M30 66v18M70 66v18" stroke="#5F8A70" strokeWidth="6" strokeLinecap="round" />
    <g className="person"><circle cx="50" cy="19" r="15" fill="#FFD23F" stroke="#16291F" strokeWidth="3" /><path d="M25 88V62a25 25 0 0 1 50 0v26z" fill="#FFD23F" stroke="#16291F" strokeWidth="3" strokeLinejoin="round" /></g>
    <rect x="17" y="80" width="66" height="13" rx="6.5" fill="#DCEADC" stroke="#5F8A70" strokeWidth="3" /><path d="M23 93v35M77 93v35" stroke="#5F8A70" strokeWidth="6" strokeLinecap="round" />
    <g className="person"><path d="M39 92v30M61 92v30" stroke="#16291F" strokeWidth="9" strokeLinecap="round" /></g>
  </svg>
);
/** The row of chairs. Before a result every chair looks the same, and everyone who is in sits down at the same moment. */
export function Hall({ title, sub, seats, note, reveal, focus, level: H = 'h2' }: { title: string; sub: string; seats: HallSeat[]; note?: React.ReactNode; reveal?: boolean; focus?: boolean; level?: 'h2' | 'h3' }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focus) { head.current?.scrollIntoView({ block: 'start' }); head.current?.focus({ preventScroll: true }); } }, [focus]);
  return (
    <section className={`hall${reveal ? ' reveal' : ''}`} aria-labelledby="hall-title">
      <div className="wrap said" role="status"><H id="hall-title" ref={head} tabIndex={-1}>{title}</H><p>{sub}</p></div>
      <ul className={`seats wrap${seats.length > 12 ? ' many' : ''}`}>
        {seats.map(s => <li key={s.key} className={`seat${s.isIn ? ' isin' : ''}`}><Chair /><div className="spot"><span className="name">{s.name}</span><span className="st">{s.state}</span></div></li>)}
      </ul>
      <div className="floor"><div className="wrap">{note && <p>{note}</p>}</div></div>
    </section>
  );
}

'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CIRCLE } from '@/lib/chain';
import { Stop, create, created, saved } from '@/lib/flow';
import { remember } from '@/lib/names';
import { when } from '@/lib/words';
import { choices } from './CircleView';
import { NeedWallet, useWallet } from './Wallet';
import { Problem } from './Problem';

type Person = { typed: string; state: 'looking' | 'ok' | 'missing' | 'failed' | 'org'; id?: string; name?: string };
const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export function CreateView() {
  const { signer } = useWallet();
  const [statement, setStatement] = useState(''), [names, setNames] = useState(''), [people, setPeople] = useState<Person[]>([]), [picked, setPicked] = useState<number[]>([]), [end, setEnd] = useState('');
  const [errors, setErrors] = useState<[string, string][]>([]), [review, setReview] = useState(false), [note, setNote] = useState(''), [stop, setStop] = useState<Stop | null>(null), [id, setId] = useState(''), [pending, setPending] = useState(false), [copied, setCopied] = useState('');
  const sum = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setPending(!!signer && !!saved.get('new', signer.address, 'create')); }, [signer]);
  useEffect(() => { if (errors.length) sum.current?.focus(); }, [errors]);
  useEffect(() => { if (review || id) head.current?.focus(); }, [review, id]);
  const ok = people.filter(p => p.state === 'ok'), n = ok.length, bytes = new TextEncoder().encode(statement.trim()).length, numbers = [...picked.filter(x => x < n).sort((a, b) => a - b), ...(n > 1 ? [n] : [])], deadline = end ? Math.floor(new Date(end).getTime() / 1000) : 0;

  const look = async (typed: string): Promise<Person> => {
    if (!NAME.test(typed)) return { typed, state: 'missing' };
    try {
      const r = await fetch(`https://api.github.com/users/${typed}`, { headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit' });
      if (r.status === 404) return { typed, state: 'missing' }; if (!r.ok) return { typed, state: 'failed' };
      const u = await r.json(); if (u.type !== 'User') return { typed, state: 'org' };
      remember(String(u.id), u.login); return { typed, state: 'ok', id: String(u.id), name: u.login };
    } catch { return { typed, state: 'failed' }; }
  };
  const add = async () => {
    const typed = [...new Set(names.split(/[\s,;]+/).map(x => x.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '')).filter(Boolean))].filter(t => !people.some(p => p.typed.toLowerCase() === t.toLowerCase() || p.name?.toLowerCase() === t.toLowerCase())).slice(0, 30 - people.length);
    if (!typed.length) { setNames(''); return; }
    setNames(''); setPeople(l => [...l, ...typed.map(t => ({ typed: t, state: 'looking' as const }))]);
    const found = await Promise.all(typed.map(look));
    setPeople(l => l.map(p => found.find(f => f.typed === p.typed) ?? p).filter((p, i, a) => !p.id || a.findIndex(q => q.id === p.id) === i));
  };
  const again = async () => { const bad = people.filter(p => p.state === 'failed'); setPeople(l => l.map(p => p.state === 'failed' ? { ...p, state: 'looking' } : p)); const found = await Promise.all(bad.map(p => look(p.typed))); setPeople(l => l.map(p => found.find(f => f.typed === p.typed) ?? p)); };
  const toReview = (e: React.FormEvent) => {
    e.preventDefault(); const x: [string, string][] = [];
    if (!bytes) x.push(['statement', 'Write the statement.']); if (bytes > 1000) x.push(['statement', 'Make the statement shorter.']);
    if (names.trim()) x.push(['names', 'Add the names you typed, or clear the box.']);
    else if (people.some(p => p.state === 'looking')) x.push(['names', 'Wait until every name is found.']); else if (people.some(p => p.state !== 'ok')) x.push(['names', 'Fix or remove the names that were not found.']); else if (n < 2) x.push(['names', 'Invite at least 2 people.']);
    if (!deadline) x.push(['end', 'Choose when answers close.']); else if (deadline < Date.now() / 1000 + 600) x.push(['end', 'Choose a time at least 10 minutes from now.']); else if (deadline > Date.now() / 1000 + 364 * 86400) x.push(['end', 'Choose a time within one year.']);
    setErrors(x); if (!x.length) setReview(true);
  };
  const run = async (f: () => Promise<string>) => { setStop(null); try { setId(await f()); setPending(false); } catch (e) { setStop(e instanceof Stop ? e : new Stop('chain')); } finally { setNote(''); setPending(!!signer && !!saved.get('new', signer.address, 'create')); } };
  const wrong = (f: string) => errors.find(e => e[0] === f)?.[1], w = deadline ? when(deadline) : null;

  if (id) { const url = `${location.origin}/c/${id}`; return (
    <div className="wrap narrow stack"><h1 className="calm" ref={head} tabIndex={-1}>Circle {id} is open</h1><p>Send this link to the people you invited. We do not contact them.</p><code className="copy">{url}</code>
      <div className="row"><button onClick={() => navigator.clipboard.writeText(url).then(() => setCopied('Copied.'), () => setCopied('Copying is blocked here. Select the link and copy it yourself.'))}>Copy the link</button><Link className="button quiet" href={`/c/${id}`}>Open the circle</Link></div><p role="status" className="none">{copied}</p></div>); }
  if (pending && !note) return (
    <div className="wrap narrow stack"><h1 className="calm">A circle you sent has not arrived yet</h1><p>Check before you create another, or you may end up with two.</p><Problem stop={stop} /><button onClick={() => run(() => created(signer!, setNote))}>Check again</button></div>);

  const Preview = () => (
    <section className="box stack" aria-label="What invited people will read"><p className="soft">What invited people will read</p><p className="statement" style={{ font: '600 1.5rem/1.25 var(--head)' }}>{statement.trim() || 'Your statement'}</p>
      <p>{n > 1 ? `${n} people are invited. They can choose ${choices(numbers)}.` : 'The people you invite, and what they can choose.'}</p>{w && <p>Answers close <b>{w.date}</b>, {w.zone}.</p>}</section>);
  if (review) return (
    <div className="wrap narrow stack big"><h1 className="calm" ref={head} tabIndex={-1}>Check it. It can never be changed.</h1><Preview />
      <section className="stack"><h2>Invited</h2><p>{ok.map(p => p.name).join(', ')}</p></section>
      <ul className="plain"><li>The statement, the list, the choices and the closing time are public and permanent.</li><li>You get no special power. You cannot see answers, stop the circle or add people.</li><li>Asking the same people again with a slightly different list can give answers away.</li></ul>
      <NeedWallet why="Creating a circle is one transaction. It costs about 0.0001 test BNB in network fees.">
        {note ? <p role="status" className="progress">{note}</p> : <div className="row"><button onClick={() => run(() => create(signer!, statement.trim(), ok.map(p => p.id!), numbers, deadline, setNote))}>Create this circle</button><button className="quiet" onClick={() => { setReview(false); setStop(null); }}>Go back and edit</button></div>}
        <Problem stop={note ? null : stop} /></NeedWallet></div>);
  return (
    <form className="wrap narrow stack big" onSubmit={toReview} noValidate>
      <div className="stack"><h1 className="calm">Create a circle</h1><p>Write what people would agree to, and choose who is asked.</p></div>
      {errors.length > 0 && <div ref={sum} tabIndex={-1} className="problem" role="alert"><b>Before you can go on:</b><ul className="plain">{errors.map(([f, t]) => <li key={f + t}><a href={`#${f}`} onClick={e => { e.preventDefault(); document.getElementById(f)?.focus(); }}>{t}</a></li>)}</ul></div>}
      <div className="field"><label htmlFor="statement">Statement</label><span className="hint" id="statement-hint">One clear sentence. For example: “We, the maintainers, will move this project to a new home on 1 March.”</span>
        <textarea id="statement" rows={4} value={statement} onChange={e => setStatement(e.target.value)} aria-invalid={!!wrong('statement')} aria-describedby="statement-hint statement-size" /><span className="hint" id="statement-size">{bytes > 1000 ? `${bytes - 1000} too many of 1,000` : `${bytes} of 1,000`} bytes. Most letters are one byte.</span></div>
      <div className="field"><label htmlFor="names">GitHub names to invite</label><span className="hint" id="names-hint">From 2 to 30 people. Separate names with a comma or a new line. Include yourself if you want to answer.</span>
        <textarea id="names" rows={2} value={names} autoCapitalize="none" spellCheck={false} onChange={e => setNames(e.target.value)} aria-invalid={!!wrong('names')} aria-describedby="names-hint" /><div><button type="button" className="quiet" onClick={add}>Add these names</button></div>
        <div role="status">{people.length > 0 && `${n} of ${people.length} found on GitHub.`}</div>
        <ul className="found">{people.map(p => <li key={p.typed} className={p.state === 'ok' || p.state === 'looking' ? '' : 'bad'}><span><b>{p.name ?? p.typed}</b>{p.state === 'looking' ? ' Looking…' : p.state === 'missing' ? ' No such account' : p.state === 'org' ? ' This is an organisation, not a person' : p.state === 'failed' ? ' GitHub did not answer' : ''}</span><button type="button" className="link" aria-label={`Remove ${p.name ?? p.typed}`} onClick={() => setPeople(l => l.filter(q => q !== p))}>Remove</button></li>)}</ul>
        {people.some(p => p.state === 'failed') && <div><button type="button" className="quiet" onClick={again}>Look up again</button></div>}</div>
      <fieldset><legend>What people can choose</legend><p className="hint soft">“No” and “all of us” are always there. Add up to 5 numbers in between, such as a third, half and most of the group.</p>
        {n < 3 ? <p style={{ marginTop: '.6rem' }}>{n < 2 ? 'Add people first.' : 'With 2 people there is nothing in between.'}</p> : <div className="chips">{Array.from({ length: n - 2 }, (_, i) => i + 2).map(x => <label key={x} className="chip"><input type="checkbox" checked={picked.includes(x)} disabled={!picked.includes(x) && picked.filter(q => q < n).length >= 5} onChange={e => setPicked(l => e.target.checked ? [...l, x] : l.filter(q => q !== x))} />{x}</label>)}</div>}</fieldset>
      <div className="field"><label htmlFor="end">Answers close</label><span className="hint" id="end-hint">In your own time zone{w ? `: ${w.zone}` : ''}. From 10 minutes to one year from now.</span><input id="end" type="datetime-local" value={end} min={local(new Date())} onChange={e => setEnd(e.target.value)} aria-invalid={!!wrong('end')} aria-describedby="end-hint" /></div>
      <Preview />
      <button type="submit">Review the circle</button>
    </form>);
}
export { CIRCLE };

'use client';
import Link from 'next/link';
/** The three ways a circle can fail to show, which must never be mixed up. */
export function NoCircle({ id, state, retry }: { id: string; state: 'loading' | 'missing' | 'failed'; retry(): void }) {
  return (
    <div className="wrap narrow stack" aria-busy={state === 'loading'}>
      {state === 'loading' ? <><h1 className="calm">Circle {id.slice(0, 18)}</h1><p role="status" className="progress">Reading it from BNB Testnet</p></>
        : state === 'missing' ? <><h1 className="calm">There is no circle {id.slice(0, 18)}</h1><p>The link may be wrong or cut off.</p><Link className="button" href="/">Go to the start</Link></>
        : <div role="alert" className="stack"><h1 className="calm">We could not read BNB Testnet</h1><p>This says nothing about the circle itself. Both public servers we use did not answer.</p><button onClick={retry}>Try again</button></div>}
    </div>
  );
}

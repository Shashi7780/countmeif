'use client';
import { useEffect, useState } from 'react';
import { MADE_UP } from './chain';
const known = new Map<string, string>();
/** GitHub names for account numbers. Names can change, the number cannot, so a missing name shows the number. */
export function useNames(ids: string[], madeUp = false) {
  const [, tick] = useState(0);
  const key = madeUp ? '' : ids.join(',');
  useEffect(() => {
    const missing = key.split(',').filter(i => i && !known.has(i));
    if (!missing.length) return;
    let gone = false;
    fetch(`/api/names?ids=${missing.join(',')}`).then(r => r.ok ? r.json() : {}).then((m: Record<string, string>) => {
      for (const [k, v] of Object.entries(m)) known.set(k, v);
      if (!gone) tick(x => x + 1);
    }).catch(() => {});
    return () => { gone = true; };
  }, [key]);
  return (id: string) => madeUp ? MADE_UP[Number(id) - 1] : known.get(id) ?? `Account ${id}`;
}
export const remember = (id: string, name: string) => known.set(id, name);

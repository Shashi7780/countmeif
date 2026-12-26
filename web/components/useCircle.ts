'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getCircle, type Circle } from '@/lib/chain';
/** Loads a circle and keeps it fresh. An older copy stays on screen, marked as old, if a refresh fails. */
export function useCircle(id: string, every = 15000) {
  const [circle, set] = useState<Circle | null | undefined>(undefined), [failed, fail] = useState(false), [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const skew = useRef(0), turn = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try { const c = await getCircle(id); if (mine !== turn.current) return; if (c) skew.current = Math.min(0, c.chainTime - Date.now() / 1000 + 5); set(c); fail(false); } catch { if (mine === turn.current) fail(true); }
  }, [id]);
  useEffect(() => {
    reload();
    const a = setInterval(() => { if (!document.hidden) reload(); }, every), b = setInterval(() => setNow(Math.floor(Date.now() / 1000 + skew.current)), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [reload, every]);
  return { circle, failed, now, reload };
}

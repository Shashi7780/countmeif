import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
const cache = new Map<string, { name: string; at: number }>();
const DAY = 86_400_000;
export async function GET(req: NextRequest) {
  const ids = [...new Set((req.nextUrl.searchParams.get('ids') ?? '').split(','))].filter(i => /^[1-9]\d{0,11}$/.test(i)).slice(0, 30);
  const out: Record<string, string> = {};
  await Promise.all(ids.map(async id => {
    const c = cache.get(id);
    if (c && Date.now() - c.at < DAY) { out[id] = c.name; return; }
    try {
      const r = await fetch(`https://api.github.com/user/${id}`, {
        headers: { 'User-Agent': 'countmeif', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
        signal: AbortSignal.timeout(6000), cache: 'no-store',
      });
      const u = r.ok ? await r.json() : null;
      if (u && String(u.id) === id && /^[A-Za-z0-9-]{1,39}$/.test(u.login)) { if (cache.size > 5000) cache.clear(); cache.set(id, { name: u.login, at: Date.now() }); out[id] = u.login; }
      else if (c) out[id] = c.name;
    } catch { if (c) out[id] = c.name; }
  }));
  return NextResponse.json(out);
}

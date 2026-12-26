// Asks Primus to prove what GitHub says about one gist. This is the only place with a secret.
// It sees a gist id, a circle and a wallet, all of which become public anyway. It never sees an answer.
import { NextRequest, NextResponse } from 'next/server';
import { isAddress } from 'ethers';
import { CIRCLE, getCircle, validId } from '@/lib/chain';
import { gistText, judgeGist } from '@/lib/gist';
import { busy, prove } from '@/lib/prove';
export const runtime = 'nodejs';
export const maxDuration = 90;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const seen = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  if (req.headers.get('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin') return fail('origin', 403);
  const b = await req.json().catch(() => null);
  if (!b || !/^[0-9a-f]{20,40}$/.test(b.gist) || !validId(String(b.circle)) || !isAddress(b.wallet)) return fail('input', 400);
  const who = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local', now = Date.now();
  const recent = (seen.get(who) ?? []).filter(t => now - t < 600_000);
  if (recent.length >= 10) return fail('limit', 429);
  if (seen.size > 5000) seen.clear();
  seen.set(who, [...recent, now]);
  // Check first, so that only proofs that can work use up the project's quota.
  const circle = await getCircle(String(b.circle)).catch(() => undefined);
  if (circle === undefined) return fail('chain', 502);
  if (!circle || circle.deadline <= now / 1000) return fail('closed', 409);
  let g: any;
  try {
    const r = await fetch(`https://api.github.com/gists/${b.gist}`, { headers: { 'User-Agent': 'countmeif', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) }, signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (r.status === 404) return fail('missing', 409);
    if (!r.ok) return fail('github', 502);
    g = await r.json();
  } catch { return fail('github', 502); }
  const j = judgeGist(g, gistText(CIRCLE, String(b.circle), b.wallet), circle.invited);
  if (!j.ok) return fail(j.why, 409);
  if (busy()) return fail('busy', 503);
  try { return NextResponse.json({ account: j.account, gistId: b.gist, createdAt: g.created_at, ...(await prove(b.gist, b.wallet)) }); }
  catch (e) { return fail((e as Error)?.message === 'setup' ? 'setup' : 'primus', 502); }
}

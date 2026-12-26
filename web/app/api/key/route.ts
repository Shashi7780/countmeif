// Where Primus keeps its public encryption key. Its service answers web pages only from its own list of addresses, so
// this server asks for us. The key itself is loaded by the browser, straight from Primus, and checked there.
import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const STORE = /^https:\/\/kms-ciphertext\.s3\.us-east-1\.amazonaws\.com\/[\w\-/]+\/[0-9a-f]{64}$/;
let last: { pk: string; crs: string; at: number } | undefined;
export async function GET() {
  if (!last || Date.now() - last.at > 600_000) try {
    const r = (await (await fetch('https://jazz-test.primuslabs.xyz/v2/keyurl', { signal: AbortSignal.timeout(8000), cache: 'no-store' })).json()).response;
    const pk = r.fheKeyInfo[0].fhePublicKey.urls[0], crs = r.crs['2048'].urls[0];
    if (!STORE.test(pk) || !STORE.test(crs)) throw new Error('unexpected place');
    last = { pk, crs, at: Date.now() };
  } catch { if (!last) return NextResponse.json({ error: 'primus' }, { status: 502 }); }
  return NextResponse.json({ pk: last.pk, crs: last.crs });
}

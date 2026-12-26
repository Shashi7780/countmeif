// Server only: the one place that uses the Primus app secret.
import { createRequire } from 'module';
const FIELDS = [['account', '$.owner.id'], ['author', '$.history[0].user.id'], ['committed', '$.history[0].committed_at'], ['created', '$.created_at'], ['text', '$.description']];
let kit: Promise<any> | undefined, line: Promise<unknown> = Promise.resolve(), waiting = 0;
export const busy = () => waiting >= 6;

async function start() {
  const id = process.env.PRIMUS_APP_ID, secret = process.env.PRIMUS_APP_SECRET;
  if (!id || !secret) throw new Error('setup');
  const { PrimusCoreTLS } = createRequire(import.meta.url)('@primuslabs/zktls-core-sdk');
  const z = new PrimusCoreTLS();
  // The hub sometimes shows a secret without its first zero.
  await z.init(id, /^0x[0-9a-f]{63}$/i.test(secret) ? '0x0' + secret.slice(2) : secret, 'wasm');
  return z;
}
/** Primus's kit can make only one proof at a time, so people wait in line. */
export async function prove(gist: string, wallet: string): Promise<{ timestampMs: number; signature: string }> {
  waiting++;
  const mine = line.then(async () => {
    const z = await (kit ??= start().catch(e => { kit = undefined; throw e; }));
    const r = z.generateRequestParams({ url: `https://api.github.com/gists/${gist}`, method: 'GET', header: { 'User-Agent': 'countmeif', Accept: 'application/vnd.github+json' }, body: '' },
      FIELDS.map(([keyName, parsePath]) => ({ keyName, parseType: 'json', parsePath })), wallet);
    r.setAttMode({ algorithmType: 'proxytls' });
    const a = await z.startAttestation(r, 60_000);
    return { timestampMs: Number(a.timestamp), signature: a.signatures[0] as string };
  });
  line = mine.catch(() => {});
  try { return await mine; } finally { waiting--; }
}

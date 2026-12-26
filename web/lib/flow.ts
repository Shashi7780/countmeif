'use client';
import { type Log, hexlify, toBeHex, concat, isAddress, getAddress, BrowserProvider, type TransactionReceipt } from 'ethers';
import { ACCESS, CIRCLE, DECRYPTION, INPUTS, CHAIN_ID, PRIMUS_CONFIG, STEP, circleAbi, circleAt, findLogs, getCircle, primusAbi, providers, read, revertName, sleep } from './chain';
import { Contract } from 'ethers';

export type Eip1193 = { request(a: { method: string; params?: unknown[] }): Promise<any>; on?(e: string, f: (...a: any[]) => void): void; removeListener?(e: string, f: (...a: any[]) => void): void };
export type Signer = { address: string; wallet: Eip1193 };

/** Why something stopped. "unknown" means it may still have gone through, so never repeat it blindly. */
export type Why = 'rejected' | 'funds' | 'unknown' | 'refused' | 'primus' | 'chain' | 'key' | 'threads' | 'encrypt' | 'closed' | 'proof';
export class Stop extends Error {
  constructor(public why: Why, public detail = '') { super(why); }
}
export type Note = (text: string) => void;

// ---- What survives a reload: public transaction numbers only. Never an answer. ----
const slot = (circle: string, wallet: string, what: string) => `countmeif:${CIRCLE.slice(2, 10)}:${circle}:${wallet.slice(2, 10).toLowerCase()}:${what}`;
export const saved = {
  get(c: string, w: string, k: string) { try { const v = localStorage.getItem(slot(c, w, k)); return v && /^0x[0-9a-f]{64}$/.test(v) ? v : null; } catch { return null; } },
  set(c: string, w: string, k: string, hash: string) { try { localStorage.setItem(slot(c, w, k), hash); } catch { /* private mode: only a reload loses it */ } },
  drop(c: string, w: string, ...ks: string[]) { try { ks.forEach(k => localStorage.removeItem(slot(c, w, k))); } catch { /* same */ } },
};

// ---- Transactions ----
const isRejection = (e: any) => [e?.code, e?.info?.error?.code, e?.error?.code].some(c => c === 4001 || c === 'ACTION_REJECTED');
const words = (e: any) => String(e?.info?.error?.message ?? e?.error?.message ?? e?.shortMessage ?? e?.message ?? '');

export async function send(s: Signer, t: { to: string; data: string; value?: bigint }): Promise<string> {
  const value = t.value ?? 0n, tx = { from: s.address, to: t.to, data: t.data, value };
  let gas: bigint, price: bigint, balance: bigint;
  try {
    [gas, price, balance] = await read(async p => Promise.all([p.estimateGas(tx), p.getFeeData().then(f => f.gasPrice ?? 100_000_000n), p.getBalance(s.address)]), 15000);
  } catch (e) {
    const name = revertName(e);
    if (name === 'DeadlinePassed') throw new Stop('closed');
    if (name) throw new Stop('refused', name);
    if (/insufficient funds/i.test(words(e))) throw new Stop('funds');
    const b = await read(p => p.getBalance(s.address)).catch(() => null);
    if (b !== null && b < value + 100_000_000_000_000n) throw new Stop('funds');
    if (/revert/i.test(words(e))) throw new Stop('refused');
    throw new Stop('chain');
  }
  gas = gas * 13n / 10n;
  if (balance < value + gas * price) throw new Stop('funds');
  try {
    return await s.wallet.request({ method: 'eth_sendTransaction', params: [{ from: s.address, to: t.to, data: t.data, value: '0x' + value.toString(16), gas: '0x' + gas.toString(16) }] });
  } catch (e) {
    if (isRejection(e)) throw new Stop('rejected');
    if (/insufficient funds/i.test(words(e))) throw new Stop('funds');
    throw new Stop('unknown', 'wallet');
  }
}
export async function mined(hash: string, ms = 90_000): Promise<TransactionReceipt> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(1500)) {
    const r = (await Promise.all(providers.map(p => p.getTransactionReceipt(hash).catch(() => null)))).find(Boolean);
    if (r) { if (r.status === 0) throw new Stop('refused'); return r; }
  }
  throw new Stop('unknown', hash);
}
async function answerOf(address: string, names: string[], id: bigint, from: number, enough = 1, ms = 90_000) {
  const topics = names.map(n => primusAbi.getEvent(n)!.topicHash);
  let early: Log[] | undefined;
  for (const end = Date.now() + ms; Date.now() < end; await sleep(1500)) {
    const now = await read(p => p.getBlockNumber()).catch(() => 0);
    if (!now) continue;
    const ask = (fromBlock: number, toBlock: number) => findLogs({ address, fromBlock, toBlock, topics: [topics, toBeHex(id, 32)] }, now).catch(() => []);
    // Someone may come back hours later, and Primus may have answered late: look at the first hour once, and always at the last hour.
    if (from <= now - 6900 && !early) { early = []; for (let a = from; a < now - 6900 && a < from + 8 * STEP && early.length < enough; a += STEP) early.push(...await ask(a, a + STEP - 1)); }
    const l = [...early ?? [], ...((early?.length ?? 0) < enough ? await ask(Math.max(from, now - 6900), now) : [])];
    const all = [...new Map(l.map(x => [x.transactionHash + x.index, x])).values()];
    if (all.length >= enough) return all.map(x => primusAbi.parseLog(x)!);
  }
  throw new Stop('primus');
}
const eventIn = (r: TransactionReceipt, name: string) => r.logs.map(l => { try { return primusAbi.parseLog(l); } catch { return null; } }).find(l => l?.name === name);

/**
 * Is Primus answering right now? Read from the chain: has anyone's recent request been left without an answer?
 * Returns when the silence began, null when Primus is answering, or 0 when nobody has asked in the last 52 minutes, so we cannot know.
 */
export async function primusSilentSince(): Promise<number | null> {
  const now = await providers[0].getBlock('latest'); if (!now) return null;
  const topic = (n: string) => primusAbi.getEvent(n)!.topicHash, asks = topic('VerifyProofRequest');
  const l = await providers[0].getLogs({ address: INPUTS, fromBlock: now.number - 6900, toBlock: now.number, topics: [[asks, topic('VerifyProofResponseConsensus'), topic('RejectProofResponse')]] });
  const at = (x: { blockNumber: number }) => x.blockNumber, answered = new Set(l.filter(x => x.topics[0] !== asks).map(x => x.topics[1]));
  const lastAnswer = Math.max(0, ...l.filter(x => x.topics[0] !== asks).map(at));
  const open = l.filter(x => x.topics[0] === asks && !answered.has(x.topics[1]) && at(x) > lastAnswer).map(at);
  if (!open.length) return lastAnswer ? null : 0;
  const since = (await providers[0].getBlock(Math.min(...open)))!.timestamp;
  return now.timestamp - since > 60 ? since : null; // it usually takes 2 to 9 seconds
}

// ---- Primus's public key: 17.9 MB, once per browser. Its file name is the fingerprint of its contents. ----
export const KEY_MB = 17.9;
let key: Promise<{ pk: Uint8Array; crs: Uint8Array }> | undefined;
async function part(url: string, got: (n: number) => void): Promise<Uint8Array> {
  const store = await caches.open('countmeif-primus-key').catch(() => null), old = await store?.match(url);
  let bytes: Uint8Array;
  if (old) { bytes = new Uint8Array(await old.arrayBuffer()); got(bytes.length); }
  else {
    const r = await fetch(url, { credentials: 'omit' });
    if (!r.ok || !r.body) throw new Error('download');
    const chunks: Uint8Array[] = [];
    for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got(value.length); }
    bytes = new Uint8Array(await new Blob(chunks as BlobPart[]).arrayBuffer());
  }
  const print = hexlify(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as BufferSource))).slice(2);
  if (!url.endsWith(print)) { await store?.delete(url); throw new Error('wrong contents'); }
  if (!old) await store?.put(url, new Response(bytes as BodyInit)).catch(() => {});
  return bytes;
}
const listeners = new Set<(mb: number) => void>();
let mb = 0;
export function loadKey(onMb?: (mb: number) => void) {
  if (onMb) { listeners.add(onMb); onMb(mb); }
  key ??= (async () => {
    mb = 0;
    const got = (n: number) => { mb += n / 1e6; listeners.forEach(f => f(mb)); };
    const r = await fetch('/api/key'); if (!r.ok) throw new Error('where');
    const u = await r.json();
    const [pk, crs] = await Promise.all([part(u.pk, got), part(u.crs, got)]);
    return { pk, crs };
  })();
  key.catch(() => { key = undefined; });
  return key.finally(() => { if (onMb) listeners.delete(onMb); }).catch(() => { throw new Stop('key'); });
}
type Kit = {
  encryptNumber(a: { number: number; pk: Uint8Array; crs: Uint8Array; contract: string; wallet: string }): Promise<Uint8Array>;
  inputProof(handles: string[], signatures: string[]): Uint8Array;
  newKey(): Promise<{ privateKey: string; publicKey: string }>;
  permit(a: { publicKey: string; contract: string; startTimestamp: number }): { domain: any; types: any; message: any };
  openOwn(a: { provider: unknown; handle: string; shares: { signature: string; payload: string; extraData: string }[]; key: { privateKey: string; publicKey: string } }): Promise<number>;
};
const kitFile = '/kit/kit.js';
const kit = (): Promise<Kit> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ kitFile);

// ---- Prove the account ----
export type Proof = { account: string; gistId: string; createdAt: string; timestampMs: number; signature: string };
export async function askProof(circle: string, wallet: string, gist: string): Promise<Proof> {
  let r: Response;
  try { r = await fetch('/api/proof', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ circle, wallet, gist }) }); } catch { throw new Stop('proof', 'server'); }
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Stop(b.error === 'closed' ? 'closed' : 'proof', b.error ?? 'server');
  return b;
}
export async function join(s: Signer, circle: string, p: Proof) {
  const hash = await send(s, { to: CIRCLE, data: circleAbi.encodeFunctionData('join', [circle, [p.account, p.gistId, p.createdAt, p.timestampMs, p.signature]]) });
  saved.set(circle, s.address, 'join', hash);
  await mined(hash); saved.drop(circle, s.address, 'join');
}

// ---- Answer ----
export const answerFee = (circle: string, wallet: string): Promise<bigint> => read(p => circleAt(p).answerFee(circle, wallet));
/** First half: the number becomes an encrypted answer and Primus accepts it. After this the number is not needed. */
export async function handIn(s: Signer, circle: string, number: number, note: Note) {
  if (!globalThis.crossOriginIsolated) throw new Stop('threads');
  note('Getting the encryption key');
  const { pk, crs } = await loadKey();
  note('Encrypting on this device');
  let sealed: Uint8Array;
  try { sealed = await (await kit()).encryptNumber({ number, pk, crs, contract: getAddress(CIRCLE), wallet: getAddress(s.address) }); }
  catch { throw new Stop('encrypt'); } // no details on purpose
  note('Confirm in your wallet: 1 of 2');
  const hash = await send(s, { to: INPUTS, data: primusAbi.encodeFunctionData('requestVerifyProof', [CHAIN_ID, CIRCLE, s.address, sealed, '0x00']) });
  saved.set(circle, s.address, 'sealed', hash);
}
/** Second half. Can be picked up after a reload, from the first transaction alone. */
export async function deliver(s: Signer, circle: string, note: Note) {
  const first = saved.get(circle, s.address, 'sealed');
  let last = saved.get(circle, s.address, 'answer');
  if (!last) {
    if (!first) throw new Stop('refused');
    note('Waiting for BNB Testnet');
    let r: TransactionReceipt;
    try { r = await mined(first); } catch (e) { if ((e as Stop).why === 'refused') saved.drop(circle, s.address, 'sealed'); throw e; }
    const id = eventIn(r, 'VerifyProofRequest')!.args[0] as bigint;
    note('Primus is checking the encrypted answer');
    const [l] = await answerOf(INPUTS, ['VerifyProofResponseConsensus', 'RejectProofResponse'], id, r.blockNumber);
    if (l.name === 'RejectProofResponse') { saved.drop(circle, s.address, 'sealed'); throw new Stop('primus', 'rejected'); }
    const handles = [...l.args[1]] as string[], proof = hexlify((await kit()).inputProof(handles, [...l.args[2]]));
    note('Confirm in your wallet: 2 of 2');
    // If the wallet lost track earlier, the answer may already be there.
    const there = () => read(p => circleAt(p).answerHandle(circle, s.address)).then(h => String(h).toLowerCase() === handles[0].toLowerCase()).catch(() => false);
    if (await there()) { saved.drop(circle, s.address, 'sealed'); return; }
    const fee = await answerFee(circle, s.address).catch(() => { throw new Stop('chain'); });
    last = await send(s, { to: CIRCLE, data: circleAbi.encodeFunctionData('answer', [circle, handles[0], proof]), value: fee });
    saved.set(circle, s.address, 'answer', last);
  }
  note('Waiting for BNB Testnet');
  try { await mined(last); } catch (e) {
    if ((e as Stop).why === 'refused') saved.drop(circle, s.address, 'answer'); // the sealed answer is still good
    throw e;
  }
  saved.drop(circle, s.address, 'answer', 'sealed');
}
/** Open your own answer. Primus sends the parts back locked to a key that only this page has, and only until it closes. */
export async function openMine(s: Signer, circle: string, note: Note): Promise<number> {
  const handle: string = await read(p => circleAt(p).answerHandle(circle, s.address)).catch(() => { throw new Stop('chain'); });
  const k = await kit(), own = await k.newKey(), startTimestamp = Math.floor(Date.now() / 1000) - 60, at = getAddress(CIRCLE);
  const e = k.permit({ publicKey: own.publicKey, contract: at, startTimestamp });
  note('Sign in your wallet: 1 of 2');
  let signature: string;
  try { signature = await (await new BrowserProvider(s.wallet as any, CHAIN_ID).getSigner(s.address)).signTypedData(e.domain, e.types, e.message); }
  catch (x) { throw new Stop(isRejection(x) ? 'rejected' : 'refused'); }
  const pairs = [[handle, at]];
  await ready('isUserDecryptionReady', [s.address, pairs, '0x']);
  note('Confirm in your wallet: 2 of 2');
  const hash = await send(s, { to: DECRYPTION, data: primusAbi.encodeFunctionData('requestUserDecryption', [pairs, [startTimestamp, 1], [CHAIN_ID, [at]], s.address, own.publicKey, signature, '0x00']) });
  note('Waiting for BNB Testnet');
  const r = await mined(hash), id = eventIn(r, 'UserDecryptionRequest')!.args[0] as bigint;
  const need = Number(await read(p => new Contract(PRIMUS_CONFIG, primusAbi, p).getUserDecryptionThreshold()));
  note('Primus is sending your answer back');
  const parts = await answerOf(DECRYPTION, ['UserDecryptionResponse'], id, r.blockNumber, need);
  try {
    return await k.openOwn({ provider: providers[0], handle, key: own, shares: parts.map(p => ({ payload: p.args[2].slice(2), signature: p.args[3].slice(2), extraData: p.args[4].slice(2) })) });
  } catch { throw new Stop('primus', 'open'); }
}
async function ready(fn: string, args: unknown[]) {
  for (const end = Date.now() + 90_000; Date.now() < end; await sleep(1500))
    if (await read(p => new Contract(DECRYPTION, primusAbi, p)[fn](...args)).catch(() => false)) return;
  throw new Stop('primus');
}

// ---- Count. Anyone can do each step, and pick up where someone else stopped. ----
export async function countNext(s: Signer, id: string, note: Note): Promise<'done' | 'more'> {
  const c = await getCircle(id).catch(() => { throw new Stop('chain'); });
  if (!c || c.phase === 'formed' || c.phase === 'not-enough') return 'done';
  const go = async (fn: string, args: unknown[], value = 0n) => {
    const hash = await send(s, { to: CIRCLE, data: circleAbi.encodeFunctionData(fn, args), value });
    note('Waiting for BNB Testnet'); await mined(hash);
  };
  if (c.phase === 'open') {
    note('Confirm in your wallet: start the count');
    await go('count', [id], await read(p => circleAt(p).countFee(id)));
    return (await getCircle(id))?.phase === 'not-enough' ? 'done' : 'more';
  }
  const h = await read(p => circleAt(p).getHandles(id)), handles: string[] = c.phase === 'level' ? [h[0]] : [...h[1]];
  const mark = c.phase;
  let hash = saved.get(id, s.address, mark);
  if (!hash) {
    note('Waiting until Primus is ready');
    await ready('isPublicDecryptionReady', [handles, '0x']);
    note(c.phase === 'level' ? 'Confirm in your wallet: ask Primus for the result' : 'Confirm in your wallet: ask Primus for the names');
    hash = await send(s, { to: DECRYPTION, data: primusAbi.encodeFunctionData('requestPublicDecryption', [handles, '0x00']) });
    saved.set(id, s.address, mark, hash);
  }
  let l;
  try {
    note('Waiting for BNB Testnet');
    const r = await mined(hash), req = eventIn(r, 'PublicDecryptionRequest')!.args[0] as bigint;
    note('Primus is opening it');
    [l] = await answerOf(DECRYPTION, ['PublicDecryptionResponse'], req, r.blockNumber);
  } catch (e) { if ((e as Stop).why !== 'unknown') saved.drop(id, s.address, mark); throw e; }
  const sigs = [...l.args[2]] as string[], proof = concat([toBeHex(sigs.length, 1), ...sigs, l.args[3]]), result = l.args[1] as string;
  if (c.phase === 'level') {
    const fee = BigInt(result) === 0n ? 0n : await read(p => circleAt(p).membersFee(id));
    note('Confirm in your wallet: record it');
    await go('openLevel', [id, result, proof], fee);
  } else {
    note('Confirm in your wallet: publish the group');
    await go('openMembers', [id, result, proof]);
  }
  saved.drop(id, s.address, mark);
  const after = (await getCircle(id))?.phase;
  return after === 'formed' || after === 'not-enough' ? 'done' : 'more';
}

// ---- Create ----
export async function create(s: Signer, statement: string, invited: string[], numbers: number[], deadline: number, note: Note): Promise<string> {
  note('Confirm in your wallet');
  const before = Number(await read(p => circleAt(p).circleCount()).catch(() => { throw new Stop('chain'); }));
  let hash: string;
  try { hash = await send(s, { to: CIRCLE, data: circleAbi.encodeFunctionData('create', [statement, invited, numbers, deadline]) }); }
  catch (e) {
    if ((e as Stop).why !== 'unknown') throw e;
    // The wallet did not say whether it sent this. Look for the circle before anyone makes a second one.
    note('Looking for your circle on BNB Testnet');
    for (let i = 0; i < 8; i++, await sleep(2500)) {
      const n = Number(await read(p => circleAt(p).circleCount()).catch(() => before));
      for (let k = before + 1; k <= n; k++) { const c = await getCircle(String(k)).catch(() => null); if (c && c.organiser === getAddress(s.address) && c.statement === statement && c.deadline === deadline) return c.id; }
    }
    throw e;
  }
  saved.set('new', s.address, 'create', hash);
  return created(s, note);
}
export async function created(s: Signer, note: Note): Promise<string> {
  const hash = saved.get('new', s.address, 'create');
  if (!hash) throw new Stop('refused');
  note('Waiting for BNB Testnet');
  let r: TransactionReceipt;
  try { r = await mined(hash); } catch (e) { if ((e as Stop).why === 'refused') saved.drop('new', s.address, 'create'); throw e; }
  saved.drop('new', s.address, 'create');
  const l = r.logs.filter(x => x.address.toLowerCase() === CIRCLE.toLowerCase()).map(x => circleAbi.parseLog(x)).find(x => x?.name === 'Created');
  return String(l!.args[0]);
}
export { ACCESS, isAddress };

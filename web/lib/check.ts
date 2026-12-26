'use client';
// Checks a circle again, in the visitor's own browser, from what is on the chain. Nothing here trusts our server.
import { AbiCoder, Contract, concat, dataSlice, getBytes, id as hashOf, keccak256, recoverAddress, solidityPacked, toBeHex, toUtf8Bytes, verifyTypedData, type Log } from 'ethers';
import { ACCESS, CHAIN_ID, CIRCLE_BLOCK, DECRYPTION, PRIMUS_CONFIG, STEP, circleAbi, circleAt, findLogs, primusAbi, read, type Circle } from './chain';
import { gistText } from './gist';

export type Result = { state: 'pass' | 'fail' | 'cannot'; text: string; tx?: string };
const FIELDS = [['account', '$.owner.id'], ['author', '$.history[0].user.id'], ['committed', '$.history[0].committed_at'], ['created', '$.created_at'], ['text', '$.description']];
const CONDITION = JSON.stringify(FIELDS.map(([n, p]) => ({ op: 'REVEAL_STRING', field: p, reveal_id: n })));

/** The signer of an account proof, worked out from scratch the way Primus describes it. */
export function proofSigner(contract: string, circle: string, wallet: string, p: { account: string; gistId: string; createdAt: string; timestampMs: bigint | number; signature: string }) {
  const data = JSON.stringify({ account: String(p.account), author: String(p.account), committed: p.createdAt, created: p.createdAt, text: gistText(contract, circle, wallet) });
  return recoverAddress(keccak256(solidityPacked(['address', 'bytes32', 'bytes32', 'string', 'string', 'uint64', 'string'],
    [wallet, hashOf(`https://api.github.com/gists/${p.gistId}GET`), hashOf(FIELDS.flat().join('')), data, CONDITION, p.timestampMs, '{"algorithmType":"proxytls"}'])), p.signature);
}
/** Who signed an opened result. The proof is: how many signatures, the signatures, then extra data. */
export function openedBy(handles: string[], result: string, proof: string): string[] {
  const n = getBytes(proof)[0], sigs = Array.from({ length: n }, (_, i) => dataSlice(proof, 1 + 65 * i, 66 + 65 * i)), extraData = dataSlice(proof, 1 + 65 * n);
  return sigs.map(s => verifyTypedData({ name: 'Decryption', version: '1', chainId: CHAIN_ID, verifyingContract: DECRYPTION },
    { PublicDecryptSignData: [{ name: 'ctHandles', type: 'bytes32[]' }, { name: 'decryptedResult', type: 'bytes' }, { name: 'extraData', type: 'bytes' }] },
    { ctHandles: handles, decryptedResult: result, extraData }, s));
}

const blockOf = (n: number | 'latest') => read(async p => { const b = await p.getBlock(n); if (!b) throw new Error('gone'); return b; });
async function blockAt(time: number, latest: { number: number; timestamp: number }) {
  let hi = latest.number, hiT = latest.timestamp, lo = Math.max(CIRCLE_BLOCK, hi - 100_000), loT = (await blockOf(lo)).timestamp;
  for (let i = 0; i < 12; i++) {
    const per = (hiT - loT) / (hi - lo), g = Math.min(latest.number, Math.max(CIRCLE_BLOCK, Math.round(hi - (hiT - time) / per)));
    const b = await blockOf(g);
    if (Math.abs(b.timestamp - time) < 60 || g === hi || g === lo) return g;
    if (b.timestamp > time) { hi = g; hiT = b.timestamp; if (lo >= hi) { lo = Math.max(CIRCLE_BLOCK, hi - 100_000); loT = (await blockOf(lo)).timestamp; } } else { lo = g; loT = b.timestamp; }
  }
  return lo;
}
/** Walks through the chain's records in pieces, several at once, until `enough` says stop. */
async function scan(address: string, topics: (string | string[] | null)[], from: number, to: number, back: boolean, enough: (l: Log[]) => boolean, latest: number, tell?: (searched: number) => void, limit = 220) {
  const pieces: [number, number][] = [];
  // Big steps where the fast server still remembers, small ones before that.
  const edge = Math.max(from, latest - 6900), fresh: [number, number][] = to > edge ? [[edge, to]] : [], end = Math.min(to, edge - 1);
  if (back) { pieces.push(...fresh); for (let b = end; b >= from && pieces.length < limit; b -= STEP) pieces.push([Math.max(from, b - STEP + 1), b]); }
  else { for (let a = from; a <= end && pieces.length < limit; a += STEP) pieces.push([a, Math.min(end, a + STEP - 1)]); if (pieces.length < limit) pieces.push(...fresh); }
  const got: Log[] = [];
  for (const [i, [fromBlock, toBlock]] of pieces.entries()) {
    if (enough(got)) break;
    got.push(...await findLogs({ address, topics, fromBlock, toBlock }, latest)); tell?.(latest - fromBlock);
  }
  return got;
}
/** Primus's hidden values carry the number of the block they were made in (checked against our own transactions). */
export const madeIn = (handle: string) => Number(BigInt('0x' + handle.slice(42, 58)));
const event = (n: string) => circleAbi.getEvent(n)!.topicHash;

export async function checkAccounts(c: Circle, name: (id: string) => string, tell: (account: string, r: Result) => void, searched?: (n: number) => void) {
  const latest = await blockOf('latest'), end = c.deadline < latest.timestamp ? await blockAt(c.deadline, latest) + 200 : latest.number;
  const signer: string = await read(p => circleAt(p, c.at).PRIMUS_SIGNER());
  const done = new Set<string>();
  const seen = new Set<string>(), work: Promise<void>[] = [];
  const enough = (logs: Log[]) => { for (const l of logs) if (!seen.has(l.topics[2])) { seen.add(l.topics[2]); work.push(one(l)); } return seen.size >= c.seats.length; };
  const one = async (l: Log) => {
    const account = String(BigInt(l.topics[2])), seat = c.seats.find(s => s.account === account);
    if (!seat || done.has(account)) return;
    done.add(account);
    try {
      const tx = await read(async p => { const t = await p.getTransaction(l.transactionHash); if (!t) throw new Error('gone'); return t; });
      const call = tx.to?.toLowerCase() === c.at.toLowerCase() ? circleAbi.parseTransaction({ data: tx.data }) : null;
      if (call?.name !== 'join') return tell(account, { state: 'cannot', text: 'This person joined through another program, so this page cannot read their proof.', tx: l.transactionHash });
      const [, g] = call.args, ok = String(call.args[0]) === c.id && String(g[0]) === account &&
        proofSigner(c.at, c.id, seat.wallet, { account, gistId: g[1], createdAt: g[2], timestampMs: g[3], signature: g[4] }) === signer;
      tell(account, ok ? { state: 'pass', text: c.test ? 'Signed by our own test key. This is a stand-in, not a real GitHub account.' : `Primus signed that ${name(account)} wrote a gist naming this circle and this wallet.`, tx: l.transactionHash }
        : { state: 'fail', text: 'The signature does not match this account, circle and wallet.', tx: l.transactionHash });
    } catch { tell(account, { state: 'cannot', text: 'The proof could not be loaded from BNB Testnet.', tx: l.transactionHash }); }
  };
  const topics = [event('AccountProven'), toBeHex(BigInt(c.id), 32)];
  // Someone who answered proved their account shortly before. Their hidden answer says when, so look there first.
  const near = (await Promise.all(c.seats.filter(s => s.answered).map(async s => ({ account: s.account, at: madeIn(await read(p => circleAt(p, c.at).answerHandle(c.id, s.wallet))) })))).sort((a, b) => b.at - a.at);
  let low = Infinity;
  for (const n of near) {
    const key = toBeHex(BigInt(n.account), 32);
    for (let b = Math.min(n.at, low - 1), k = 0; k < 6 && !seen.has(key); b -= STEP, k++) { low = Math.max(CIRCLE_BLOCK, b - STEP + 1); enough(await findLogs({ address: c.at, topics, fromBlock: low, toBlock: b }, latest.number)); }
  }
  // Whoever is left proved an account long before answering, or never answered. Walk back from the end.
  if (seen.size < c.seats.length) await scan(c.at, topics, CIRCLE_BLOCK, Math.min(end, latest.number), true, enough, latest.number, searched);
  await Promise.all(work);
  for (const s of c.seats) if (!done.has(s.account)) tell(s.account, { state: 'cannot', text: 'Its record was not found. This can happen when someone proved their account long before they answered. Free servers let us search back only about a day.' });
}

export async function checkResult(c: Circle): Promise<{ opened: Result; names: Result; rule: Result }> {
  const h = await read(p => circleAt(p, c.at).getHandles(c.id)), levelHandle: string = h[0], members: string[] = [...h[1]], order: number[] = [...h[3]].map(Number);
  const answered = c.seats.filter(s => s.answered).length;
  if (/^0x0+$/.test(levelHandle)) {
    const few = c.phase === 'not-enough' && answered < c.numbers[0];
    const t = `Only ${answered} answered, and the lowest number to pick was ${c.numbers[0]}. No group was possible, so nothing was opened.`;
    return { opened: { state: few ? 'pass' : 'fail', text: few ? t : 'The circle says it is finished, but nothing was counted.' }, names: { state: 'pass', text: 'No names were opened.' }, rule: { state: few ? 'pass' : 'fail', text: few ? t : 'The public facts do not fit the result.' } };
  }
  const cfg = await read(async p => { const k = new Contract(PRIMUS_CONFIG, primusAbi, p); return { signers: [...await k.getKmsSigners()] as string[], need: Number(await k.getPublicDecryptionThreshold()) }; });
  const latest = await blockOf('latest'), from = madeIn(c.phase === 'formed' ? members[0] : levelHandle), caller = toBeHex(c.at, 32);
  // Our contract's call that opened something is found by the exact hidden value it opened.
  const finish = await scan(c.at, [[event('GroupFormed'), event('NotEnoughThisTime')], toBeHex(BigInt(c.id), 32)], from, latest.number, false, l => l.length > 0, latest.number);
  const load = async (hash: string) => { const t = await read(async p => { const x = await p.getTransaction(hash); if (!x) throw new Error('gone'); return x; }); return circleAbi.parseTransaction({ data: t.data }); };
  const signedWell = (handles: string[], result: string, proof: string) => { const by = new Set(openedBy(handles, result, proof)); return by.size >= cfg.need && [...by].every(a => cfg.signers.includes(a)); };
  const gone: Result = { state: 'cannot', text: 'The record was not found. Free servers let us search only about a day.' };
  if (!finish.length) return { opened: gone, names: gone, rule: gone };
  const endTx = finish[0].transactionHash;
  let levelTx = endTx;
  if (c.phase === 'formed') {
    const want = members[0].toLowerCase();
    const opens = await findLogs({ address: ACCESS, topics: [primusAbi.getEvent('AllowedForDecryption')!.topicHash, caller], fromBlock: from, toBlock: from }, latest.number);
    const o = opens.find(x => x.data.toLowerCase().includes(want.slice(2)));
    if (!o) return { opened: gone, names: gone, rule: gone };
    levelTx = o.transactionHash;
  }
  const a = await load(levelTx);
  const levelOk = a?.name === 'openLevel' && signedWell([levelHandle], a.args[1], a.args[2]) && Number(BigInt(a.args[1])) === (c.phase === 'formed' ? c.level : 0);
  const opened: Result = { state: levelOk ? 'pass' : 'fail', tx: levelTx, text: levelOk ? `At least ${cfg.need} of Primus's ${cfg.signers.length} key holders signed the opened result, and it matches the contract.` : 'The signatures do not match the result shown.' };
  if (c.phase !== 'formed') return { opened, names: { state: 'pass', text: 'No names were opened.' }, rule: { state: levelOk ? 'pass' : 'fail', text: levelOk ? 'The opened result was "no group". That is all that was opened.' : 'The public facts do not fit the result.' } };
  const b = await load(endTx), bits = b?.name === 'openMembers' ? [...AbiCoder.defaultAbiCoder().decode(members.map(() => 'uint256'), b.args[1])].map(Number) : [];
  const namesOk = bits.length === order.length && signedWell(members, b!.args[1], b!.args[2]) && order.every((seat, i) => c.seats[seat].isMember === (bits[i] === 1));
  const size = bits.filter(x => x === 1).length, ruleOk = namesOk && levelOk && c.numbers.includes(c.level) && size >= c.level;
  return {
    opened,
    names: { state: namesOk ? 'pass' : 'fail', tx: endTx, text: namesOk ? 'The signed list of who is in matches the names shown here.' : 'The signed list does not match the names shown here.' },
    rule: { state: ruleOk ? 'pass' : 'fail', text: ruleOk ? `Nobody in the group asked for more than ${c.level} people, and ${size} are in. So every condition is met.` : 'The group is smaller than its members asked for.' },
  };
}
export { concat, toUtf8Bytes };

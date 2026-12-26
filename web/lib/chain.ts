import { Contract, Interface, JsonRpcProvider, isError, type Log } from 'ethers';
import abi from './circle-abi.json' with { type: 'json' };

export const CHAIN_ID = 97;
export const CIRCLE = (process.env.NEXT_PUBLIC_CIRCLE_ADDRESS || '0x091bBa6Ae15DBE0b9132A2951f059EaB2588E160') as string;
/**
 * Two finished circles anyone can look at. They live on a test copy of the contract, where OUR key, not Primus's, signed
 * the account proofs. The people are made up. The encryption, the count and the opened result are really Primus's.
 */
export const TEST_COPY = '0xb717921F425FE4816B5ea5aCBE970dd665E23511';
export const TEST_CIRCLES: Record<string, string> = { 'test-formed': '1', 'test-not-enough': '2' };
// "_" cannot be in a GitHub name, so none of these can be a real account.
export const MADE_UP = ['mira_k', 'jonas_w', 'tolu_a', 'priya_d', 'chen_li', 'sofia_r', 'omar_h', 'kasia_n', 'lena_b', 'ben_t'];
export const CIRCLE_BLOCK = 150_700_000; // before either copy was made
export const DECRYPTION = '0x979A0Ccee4546dCDd0234db28cFf1A06DE2eb4d7';
export const INPUTS = '0x26123D7a7406c3a1D54C15C8A129f2bdB55C4dec';
export const ACCESS = '0x73d8e6Aa72DFD64ADcdF388411A6EE3F3CFa98B5';
export const PRIMUS_CONFIG = '0xaF2e46a68AfBdf75026643f0ecFa4f355A3F22Ca';
export const EXPLORER = 'https://testnet.bscscan.com';
export const RPCS = ['https://bsc-testnet-rpc.publicnode.com', 'https://data-seed-prebsc-1-s1.bnbchain.org:8545'];

export const circleAbi = new Interface(abi);
export const primusAbi = new Interface([
  'function requestVerifyProof(uint256 chainId,address contractAddress,address userAddress,bytes ciphertextWithZKProof,bytes extraData) returns (uint256)',
  'event VerifyProofRequest(uint256 indexed zkProofId,uint256 indexed chainId,address contractAddress,address userAddress,bytes ciphertextWithZKProof,bytes extraData)',
  'event VerifyProofResponseConsensus(uint256 indexed zkProofId,bytes32[] ctHandles,bytes[] signatures)',
  'event RejectProofResponse(uint256 indexed zkProofId)',
  'function requestPublicDecryption(bytes32[] ctHandles,bytes extraData) returns (uint256)',
  'function isPublicDecryptionReady(bytes32[] ctHandles,bytes) view returns (bool)',
  'event PublicDecryptionRequest(uint256 indexed requestID,(bytes32 ctHandleOrJobId,bytes32 ciphertextDigest,address[] alphatrionTxSenderAddresses)[] ciphertextDigestInfo,address contractCaller,bytes extraData)',
  'event PublicDecryptionResponse(uint256 indexed requestID,bytes decryptedResult,bytes[] signatures,bytes extraData)',
  'function isUserDecryptionReady(address userAddress,(bytes32 ctHandle,address contractAddress)[] pairs,bytes) view returns (bool)',
  'function requestUserDecryption((bytes32 ctHandle,address contractAddress)[] pairs,(uint256 startTimestamp,uint256 durationDays) validity,(uint256 chainId,address[] addresses) contractsInfo,address userAddress,bytes publicKey,bytes signature,bytes extraData) returns (uint256)',
  'event UserDecryptionRequest(uint256 indexed requestID,(bytes32 ctHandleOrJobId,bytes32 ciphertextDigest,address[] alphatrionTxSenderAddresses)[] ciphertextDigestInfo,address userAddress,bytes publicKey,bytes extraData)',
  'event UserDecryptionResponse(uint256 indexed requestID,uint256 indexData,bytes userDecryptedData,bytes signature,bytes extraData)',
  'event AllowedForDecryption(address indexed caller,bytes32[] handlesList)',
  'function getKmsSigners() view returns (address[])',
  'function getPublicDecryptionThreshold() view returns (uint256)',
  'function getUserDecryptionThreshold() view returns (uint256)',
]);

export const providers = RPCS.map(u => new JsonRpcProvider(u, CHAIN_ID, { staticNetwork: true, batchMaxCount: 1 }));
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const inTime = <T,>(p: Promise<T>, ms: number) => Promise.race([p, sleep(ms).then(() => { throw new Error('timeout'); })]) as Promise<T>;

/**
 * Searching records. The fast free server forgets after about an hour (measured 26 December 2026: 8,000 blocks fine,
 * 15,000 gone), and may answer "none" instead of saying so. So anything older goes to a slow server that keeps
 * everything but allows about one question a second, sometimes for no more than 1,000 blocks.
 */
const OLD = 'https://97.rpc.thirdweb.com', FRESH = 7000;
export const STEP = 990;
const isFresh = (block: number, latest: number) => block > latest - FRESH;
const old = new JsonRpcProvider(OLD, CHAIN_ID, { staticNetwork: true, batchMaxCount: 1 });
let line: Promise<unknown> = Promise.resolve();
export async function findLogs(f: { address: string; topics: (string | string[] | null)[]; fromBlock: number; toBlock: number }, latest: number): Promise<Log[]> {
  if (isFresh(f.fromBlock, latest)) try { return await inTime(providers[0].getLogs(f), 9000); } catch { /* ask the other one */ }
  const mine = line.then(async () => {
    for (let k = 0; ; k++) try { const l = await inTime(old.getLogs(f), 15000); await sleep(900); return l; } catch (e) { if (k > 4) throw e; await sleep(5000); }
  });
  line = mine.catch(() => {});
  return mine;
}
/** Asks one public server, then the other. A clear "no" from the contract is an answer, not a failure. */
export async function read<T>(ask: (p: JsonRpcProvider) => Promise<T>, ms = 9000): Promise<T> {
  let last: unknown;
  for (const p of providers) {
    try { return await inTime(ask(p), ms); } catch (e) {
      if (isError(e, 'CALL_EXCEPTION') && e.data && e.data !== '0x') throw e;
      last = e;
    }
  }
  throw last;
}
export const circleAt = (p: JsonRpcProvider, at = CIRCLE) => new Contract(at, circleAbi, p);
export const revertName = (e: unknown): string | undefined => {
  const data = (e as { data?: string; info?: { error?: { data?: string } } })?.data ?? (e as { info?: { error?: { data?: string } } })?.info?.error?.data;
  if (typeof data !== 'string' || data.length < 10) return undefined;
  try { return circleAbi.parseError(data)?.name; } catch { return undefined; }
};

export type Seat = { account: string; wallet: string; answered: boolean; isMember: boolean };
export type Phase = 'open' | 'level' | 'members' | 'formed' | 'not-enough';
export type Circle = {
  /** The contract it lives in, and whether it is one of the finished test circles. */
  at: string; test: boolean;
  id: string; statement: string; organiser: string; deadline: number; invited: string[]; numbers: number[];
  phase: Phase; level: number; seats: Seat[]; chainTime: number;
};
const PHASES: Phase[] = ['open', 'level', 'members', 'formed', 'not-enough'];
export const validId = (id: string) => /^[1-9]\d{0,17}$/.test(id);

/** null means the contract says there is no such circle. Anything thrown means we could not ask. */
export async function getCircle(id: string): Promise<Circle | null> {
  const test = Object.hasOwn(TEST_CIRCLES, id), at = test ? TEST_COPY : CIRCLE;
  if (test) id = TEST_CIRCLES[id]; else if (!validId(id)) return null;
  try {
    return await read(async p => {
      const [r, block] = await Promise.all([circleAt(p, at).getCircle(id), p.getBlock('latest')]);
      return {
        id, at, test, statement: r[0], organiser: r[1], deadline: Number(r[2]), invited: [...r[3]].map(String), numbers: [...r[4]].map(Number),
        phase: PHASES[Number(r[5])], level: Number(r[6]), chainTime: block?.timestamp ?? Math.floor(Date.now() / 1000),
        seats: [...r[7]].map(s => ({ account: String(s[0]), wallet: s[1], answered: s[2], isMember: s[3] })),
      };
    });
  } catch (e) {
    if (revertName(e) === 'NoSuchCircle') return null;
    throw e;
  }
}

/** What anyone can see about a circle, in our words. */
export type State = 'open' | 'closed' | 'counting' | 'formed' | 'not-enough';
export const stateOf = (c: Circle, now: number): State =>
  c.phase === 'formed' ? 'formed' : c.phase === 'not-enough' ? 'not-enough' : c.phase !== 'open' ? 'counting' : now >= c.deadline ? 'closed' : 'open';

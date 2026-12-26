export type GistCheck = { ok: true; account: string; name: string } | { ok: false; why: 'link' | 'missing' | 'text' | 'owner' | 'old' | 'edited' | 'fork' | 'limit' | 'down' };
/** Accepts a gist link, its embed code or the bare id. */
export function gistId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/gist\.github(?:usercontent)?\.com\/(?:[A-Za-z0-9-]+\/)?([0-9a-f]{20,40})(?![0-9a-f])/) ?? s.match(/^([0-9a-f]{20,40})$/);
  return m ? m[1] : null;
}
export const gistText = (contract: string, circle: string, wallet: string) => `countmeif:97:${contract.toLowerCase()}:${circle}:${wallet.toLowerCase()}`;

/** The same things the contract will insist on, checked first so that the person hears exactly what is wrong. */
export function judgeGist(g: any, text: string, invited: string[]): GistCheck {
  const account = String(g?.owner?.id ?? ''), h = g?.history?.[0];
  if (!account) return { ok: false, why: 'missing' };
  if (g.fork_of) return { ok: false, why: 'fork' };
  if (g.description !== text) return { ok: false, why: 'text' };
  if (!invited.includes(account)) return { ok: false, why: 'owner' };
  if (h?.committed_at !== g.created_at || String(h?.user?.id) !== account) return { ok: false, why: 'edited' };
  return { ok: true, account, name: String(g.owner.login) };
}

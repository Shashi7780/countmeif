export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
/** The visitor's own time zone, always written out. */
export function when(seconds: number) {
  const d = new Date(seconds * 1000);
  const date = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);
  const part = (style: 'long' | 'longOffset') => new Intl.DateTimeFormat('en-GB', { timeZoneName: style }).formatToParts(d).find(p => p.type === 'timeZoneName')?.value ?? '';
  const zone = part('long'), offset = part('longOffset').replace('GMT', 'UTC');
  return { date: `${date}, ${time}`, zone: zone === offset || zone.startsWith('GMT') ? offset : `${zone} (${offset})` };
}
export function left(seconds: number) {
  if (seconds <= 0) return 'Closed';
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60);
  const n = (v: number, w: string) => `${v} ${w}${v === 1 ? '' : 's'}`;
  if (d) return `${n(d, 'day')}${h ? ` ${n(h, 'hour')}` : ''} left`;
  if (h) return `${n(h, 'hour')}${m ? ` ${n(m, 'minute')}` : ''} left`;
  return m ? `${n(m, 'minute')} left` : 'Less than a minute left';
}
export const list = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

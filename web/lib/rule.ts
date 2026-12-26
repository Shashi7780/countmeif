/** The public rule, in the open. Used by the demo and by tests. The real count happens under encryption. */
export const NO = 255;
/**
 * What everyone can work out about the people who answered but are not in the group.
 * "said-no": certain. It takes exactly one missing person AND an answer from everyone invited: then every number they
 * could have picked would have put them in a group. If anyone stayed silent, they may also have picked "all of us".
 */
export const whatMissingTells = (invited: number, answered: number, members: number): 'nobody' | 'said-no' | 'no-or-more' =>
  answered === members ? 'nobody' : answered - members === 1 && answered === invited ? 'said-no' : 'no-or-more';
export function largestGroup(answers: number[], numbers: number[]): { level: number; members: boolean[] } {
  let level = 0;
  for (const n of numbers) if (answers.filter(a => a <= n).length >= n) level = n;
  return { level, members: answers.map(a => level > 0 && a <= level) };
}

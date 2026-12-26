// The same words and data for both designs. All people here are made up: GitHub names cannot contain "_".
const people = ['mira_k', 'jonas_w', 'tolu_a', 'priya_dev', 'northern_lights_translation_team', 'chen_li', 'sofia_r', 'omar_h', 'kasia_n', 'ben_t'];
const many = Number(new URLSearchParams(location.search).get('n')) || 10;
for (let i = 10; i < many; i++) people.push('person_' + (i + 1)); // only for testing big circles
const answeredSoFar = [0, 1, 2, 4, 5, 7, 8];
const inGroup = [0, 1, 2, 3, 4, 5, 6, 7];
const C = {
  people, statement: 'We, the maintainers of Lanternfish, will move this project to a new home on 1 March.',
  how: 'Each person picks a hidden number: “count me in if at least 5 of us are in”, or 8, or all 10, or no. After answers close, the largest group whose conditions are all met appears together. If there is none, no one is named.',
  states: {
    waiting: {
      seat: i => (answeredSoFar.includes(i) ? 'Answered' : 'Not answered'), isIn: () => false,
      head: `7 of ${many} have answered`, sub: 'Nobody can see how.',
      when: ['Answers close', 'Sunday 31 January 2027, 18:00', 'Central European Time (UTC+1)', '2 days 4 hours left'],
      invited: 'On this list? Prove your GitHub account to answer.', action: 'Prove your GitHub account', second: 'What becomes public?',
      note: 'Everyone can see who was invited and who answered. If a group forms and you are the only person who answered but is not in it, people can tell you said no.',
    },
    formed: {
      seat: i => (inGroup.includes(i) ? 'In' : 'Answered, not in this group'), isIn: i => inGroup.includes(i),
      head: '8 people are in', sub: 'They all appeared at the same time. No name was shown before the others.',
      when: ['Result', 'Sunday 31 January 2027, 18:04', 'Central European Time (UTC+1)', 'Counted on BNB Testnet'],
      action: 'Check this result', second: 'What this does not prove',
      note: 'kasia_n and ben_t answered but are not in this group. Each of them said no, or wanted more people than this.',
    },
    notenough: {
      seat: () => 'Answered', isIn: () => false,
      head: 'Not enough this time', sub: 'No group formed. There is no count here, and no hint of how close it was.',
      when: ['Closed', 'Sunday 31 January 2027, 18:00', 'Central European Time (UTC+1)', 'Counted on BNB Testnet'],
      action: 'Check this result', second: 'What this does not prove',
      note: 'Asking the same people again with a slightly different list can give things away by comparison.',
    },
  },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const key = new URLSearchParams(location.search).get('s') || 'waiting';
const S = C.states[key] || C.states.waiting;
document.documentElement.dataset.state = key;
const fill = (id, text) => { const e = document.getElementById(id); if (e) { if (text) e.textContent = text; else e.hidden = true; } };
for (const [id, t] of Object.entries({ statement: C.statement, how: C.how, head: S.head, sub: S.sub, action: S.action, second: S.second, note: S.note, invited: S.invited, w0: S.when[0], w1: S.when[1], w2: S.when[2], w3: S.when[3] })) fill(id, t);

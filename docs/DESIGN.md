# Design notes

Status: **A, the hall, chosen by the user and built** in `web/`. B is kept below as a record.

## The main question each screen answers

| Screen | Question | One main action |
|---|---|---|
| Home | What is this, and why would I use it? | Try it |
| Create | What will everyone read, and can I change it later? | Create the circle |
| Circle | Is this happening, and what can I do now? | Changes with the state (`docs/SCREENS.md`) |
| Answer | What stays hidden, and what does not? | Send my hidden answer |
| Check | Is this result real? | Run the checks |
| Limits | What should I not believe because of this? | none |

From UX 1 (start with the task), UX 6 (questions to answer), UX 13 (say only what is known) and UI 2 (one main region).

## Shared by both directions

- **One main thing per screen.** On Circle it is the statement, then the seats or names. (UI 2)
- **Grouping by space first**, lines second, boxes last. (UI 2, 3)
- **Before the deadline all seats look the same.** Only the words "answered" and "not answered" differ. No bar, no percentage, no count of yes. (build prompt)
- **The result appears all at once**, in one 0.45 s movement with no delays between people, because a delay would suggest an order. With reduced motion it is simply there.
- **Colour never works alone.** "In" is always written as well. (UI 5)
- **Text is at least 16px**, facts are never pale grey, lines stop near 65 characters. (UI 4)
- **Light theme only.** Flat colour: no gradients, glow, glass, 3D coins or emoji.

## Compared (UI 24)

| | A. The hall | B. The notice |
|---|---|---|
| What carries attention | Drawing | Type |
| Task clarity | Result is clear without reading | Result needs reading, names are easiest here |
| Long names | Break over lines | Stay on one line |
| 30 people | Long page | Compact |
| Fits "a row of seats" | Yes, drawn chairs | Only as name strips |
| Extra work | Chair drawing, floor per row | Little |

## Roles (all in `web/app/globals.css`)

| Role | Value | Used for |
|---|---|---|
| page / surface | `#EDF4EA` / white | room, boxes and fields |
| text / soft text | `#16291F` / `#44584C` | everything read |
| action | `#1E5A3C`, darker `#174A31` on hover | the one main button per screen, floor |
| "in" | `#FFD23F` | people in the group, and the wallet part of the gist text. Nothing else |
| focus | `#0B3FD1`, white on the floor | 3px ring |
| problem | `#9B1C1C` on `#FBE9E7` | only when something failed. Advice uses a dark line instead |

Spacing steps: 0.35, 0.7, 1, 1.5, 2.25rem. Corners 14px. Targets at least 44px. More than 12 people: smaller chairs.

States: a button that cannot be used is replaced by words saying what is missing. Waiting shows the real step, never a percentage we do not know. "Not checked", "failed" and "passed" have different words, marks and borders.

## A. The hall

- **Idea:** a meeting room before a meeting. Empty chairs in a row, then everyone who is in sits down at the same moment.
- **Main region:** the chairs, across the full width.
- **Type:** Gabarito for headings, Atkinson Hyperlegible Next for everything else.
- **Colour:** pale green room, dark green floor and buttons, yellow only for people who are in.
- **Shape:** rounded, soft, drawn.
- **Good at:** showing "seats" and "together" without reading. **Risk:** long pages on a phone (10 people is about 2,000px, 30 about 3,100px), and long names break over lines.

## B. The notice

- **Idea:** a calm public notice, words only. When a group forms, the names themselves become the headline, the one loud moment.
- **Main region:** the statement, then the names. No illustration.
- **Type:** Bricolage Grotesque for the large lines, Instrument Sans for everything else.
- **Colour:** sky blue page, near-black text. Every name sits on a white strip; strips of people who are in turn green and large.
- **Shape:** wide columns, open space, one fixed side column for time and action.
- **Good at:** 30 people, long statements, sharing as a picture. **Risk:** less warm, more reading. It is the nearer of the two to a poster, which we wanted to avoid.

## How the two were tested

Same words, same ten made-up people, three states, at 320, 390, 768 and 1440px, plus 30 people at 390 and 1440px. `design/shots.mjs` checks each page for sideways scrolling, cut-off text, missing fonts and accessibility errors (axe). Not tested yet: 200% text, a screen reader, real phones, forced colours, and keyboard and reading order (both pages move blocks with CSS on phones, which axe does not notice).

Found by looking, not by the checks: B first had empty boxes beside names, which looked like something to tick. They are gone. "Written by mira_k" became the creating wallet, because the contract does not prove who the creator is on GitHub.

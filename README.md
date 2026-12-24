<h1 align="center">ReliefSync</h1>
<p align="center"><b>Can five relief desks work with no signal and still not promise the same kit twice?</b><br>
Yes, if each phone may promise only its own share of the stock.</p>
<p align="center"><a href="https://mitun-s.github.io/reliefsync/app/"><b>Open the phone app</b></a> · <a href="https://mitun-s.github.io/reliefsync/demo.html">Try the demo</a> · <a href="https://mitun-s.github.io/reliefsync/film.html">Watch the film</a> · <a href="ReliefSync_Slides.pdf">Slides (PDF)</a> · <a href="test-code">Test code</a></p>

![Five screens of the app: the form, the slip number, the stop at 0, sharing kits by QR code, and the same-family check](img/app.png)

## The problem, in four lines

- One day after Cyclone Fani, only **4 of 204** mobile stations in Puri city were working. Relief desks may have to run for days without a network.
- Each desk gives families a slip, and one store gives out the kits. When phones cannot talk, two desks can **promise the same last kit**.
- Offline apps that save now and sync later do not stop this. In our simulated camp days they promised too much **54.8%** of the time.
- ReliefSync splits the stock among the phones before the signal goes. In the same **1,000,000** simulated camp days, it never promised too much.

## Open ReliefSync

There is no account to make.

| What | Where | Time |
|---|---|---|
| **Phone app** | https://mitun-s.github.io/reliefsync/app/ in Chrome on Android. After one visit it opens in flight mode. [How to use it](app/README.md) | 5 minutes, best with 2 phones |
| **Demo** | https://mitun-s.github.io/reliefsync/demo.html | 1 minute |
| **Film of one camp day** | https://mitun-s.github.io/reliefsync/film.html | 84 seconds, no sound |
| **Slides** | [ReliefSync_Slides.pdf](ReliefSync_Slides.pdf) | 13 pages |

**To use the demo without internet:** choose **Code → Download ZIP** on this page, extract it, and double-click `demo.html`.

> The app is a prototype for a drill, not for a real camp yet. See [what works and what does not](#what-works-today-and-what-does-not). All families in the demo are made up.

## Try the demo, step by step

![The demo after a busy day with no network](img/demo.png)

### 1. Try to break the stock limit

1. Press **Cut the network**.
2. Press **Give 10 slips** at any desk, as often as you like.
3. Look at the two bars. The usual app goes past the 50 kits in the store. ReliefSync stops.
4. When a desk reaches 0, press **Hand over 3** at a desk that has units. They go to the desk with the fewest left.

In a hurry? **Show me a busy day** plays this for you. It ends with 66 promises from the usual app and 46 from ReliefSync, for 50 kits.

### 2. Check for the same family twice

Type two records and read the score. From 0.76 upwards, a person is asked to look at both. This is our first version of the check. The phone app has a [better one](#the-same-family-twice).

![Two records of the same family, with a score](img/family.png)

## How it works

Think of a cheque book. You can sign only the cheques in your own book. Before the storm, 500 kits become five books of 100, one for each phone.

**units left = received − given away − slips signed**

A phone always knows these three numbers, so it needs no network to answer yes or no. At 0 it must refuse.

![The workflow, from store to audit](flow.jpg)

| Step | What happens | Why |
|---|---|---|
| 1. Share | The store splits its kits into units and gives each phone a part | The parts add up to the stock, so all desks together cannot go past it |
| 2. Sign | One slip uses one unit on that phone | Only the phone's own number matters, so it works with no signal |
| 3. Hand over | A quiet desk takes units off its own count first, then passes them on by QR code | If the scan fails, units sit unused for a while. None is promised twice |
| 4. Join | When phones meet, they combine their records | Every record has its own number, so it is counted once, in any order |
| 5. Check | Similar records get a score, and a person decides | Names are spelt in many ways, so software should not decide alone |
| 6. Close | If a phone is lost, its units freeze until the store counts its paper slips | Only the units that were truly unused go back to work |

```mermaid
flowchart LR
  S[Store<br/>counts the kits] -->|units, before the storm| P[Desk phones<br/>each has its own share]
  P -->|signed slip| F[Family] --> K[Store<br/>gives a kit]
  P -->|records, when phones meet| L[Camp laptop<br/>hotspot only] --> O[Office<br/>copy and daily report]
```

### What is new, and what is not

The counting method is not ours. It is called a **bounded counter** and was published by Balegas and others in [2015](https://arxiv.org/abs/1503.09052). It was made for data centres, which are assumed never to lose their records. A phone in a flood can. Our part is the use for relief slips, the hand-over by QR code, and a tested way to settle a lost phone.

## What the tests show

All results are from **simulation on one laptop**. No real camp has used ReliefSync.

### One full day with no signal

500 kits, five desks, about 550 families. Average of 300 simulated days.

| Method | Kits given out | Families holding a slip with no kit |
|---|---|---|
| App that needs a server | 0 | 0 |
| Usual app that syncs later | 500 | **about 50** |
| ReliefSync, no hand-overs | about 438 | **0** |
| ReliefSync, hand-over round every 2 hours | about 496 | **0** |

The strict limit has a price. Without hand-overs, about 62 kits wait at quiet desks.

![The same day with two apps](day.jpg)

*One example day with 540 families, not the average.*

### If one phone is lost

| How it is settled | Slips with no kit, a day | Kits left stuck, a day |
|---|---|---|
| Trust what it last synced | about 9 | 0 |
| Never free its units | 0 | about 46 |
| **Count its paper slips (ours)** | **0** | **0** |

This assumes every slip from the lost phone is counted. The slips are numbered to make that possible.

### How often must desks share?

1,000 made-up days with 500 kits and no signal for 10 hours.

| Desks share kits | Kits left unused while families still asked |
|---|---|
| Never | about 64 |
| Every 5 hours | about 23 |
| Every 3 hours | about 2 |
| Every 2 hours | about 4 |
| Every hour | about 1 |

Three hours did slightly better than two, because its last round came later in the day. The time of the last round matters too.

### The same family twice

The check compares name, last 4 card digits, age and family size. Each match adds points and each mismatch takes some away ([Fellegi and Sunter's method](https://doi.org/10.1080/01621459.1969.10501049)). The points were learned on made-up camps. The table comes from five other camps with 2,000 families each, scored once.

| | First version | Now |
|---|---|---|
| Of 100 warnings, right (precision) | 79 | **96** |
| Of 100 repeats, found (recall) | 97 | 95 |
| Both together (F1) | 0.87 | **0.95** |

**Weak spot:** when a card number is missing, it finds only 74 of 100. Eastern and southern Indian first names did equally well (95 and 94 of 100). We do not report accuracy: a check that never warns would already score 99.99%.

## What works today, and what does not

| Part | Status | Evidence |
|---|---|---|
| Stock limit | Works: 0 failures in 1,000,000 simulated camp days | `results.json` → `stock` |
| Lost phone | Works: 0 failures in another 1,000,000 | `results-lost.json` |
| All phones end with the same records | Works: 1,000 of 1,000 random orders | `results.json` → `converge` |
| Changed or forged records are rejected | Works in the tests: 2,000 of 2,000. **Not in the app yet** | `results.json` → `sign` |
| Finding a family registered twice | Works on made-up names: found 473 of 500 repeats, 20 of 493 warnings were wrong | `results-match.json` |
| Phone app: slips, sharing by QR code, joining records, same-family check | Works in a desktop browser at phone size, offline: 68 checks passed, with a simulated camera. In 48,000 random camps it never passed the stock. **Real phones not tested yet** | `t-app-ui.mjs`, `results-app.json` |
| Lost-phone screen, camp laptop, office copy | **Not built** | |
| Test with volunteers or in a camp | **Not done** | |
| Stopping a phone that someone has altered | **Not possible with this design.** The signature shows which phone wrote a false slip | |

**Tools:** the app is plain JavaScript, keeps its records in the browser (IndexedDB), and uses two small QR libraries. Next come a camp laptop program (Python, FastAPI), an office database (PostgreSQL) and signed codes. Our early tests used Automerge to join records. The app does not need it, because every record has its own number and is never changed.

**Planned trials:** first a campus drill with 5 phones and 30 mock families, timed against paper. Then one cyclone shelter's yearly drill, if the authorities agree. We have not contacted them yet.

## Run the tests

You need [Node.js](https://nodejs.org). We used version 26.

```bash
git clone https://github.com/Mitun-S/reliefsync
cd reliefsync/test-code
npm ci

node t-stock.mjs 1 5000      # quick check: 5,000 camp days, stock limit
node t-lost.mjs 1 5000       # quick check: lost phones
node t-oldrule.mjs           # our first design, and how it broke
node t-app-rule.mjs 1 1500   # random camps on the app's own rules
node t-match.mjs             # same-family check on five camps
node t-app-ui.mjs            # drives the real app, needs Microsoft Edge or BROWSER=chrome
```

In `t-stock.mjs`, look for `"reliefViolations":0`. In `t-lost.mjs`, `count` is our rule and should be 0, while `guess` is the "trust the last sync" way.

To repeat the full results:

```bash
node run-all.mjs             # 1,000,000 camp days and the other tests, several minutes
node t-routine.mjs           # adds the 200-record timing to results.json
node t-lost.mjs 1 166667     # lost phones, part 1 of 6: use seeds 1 to 4 with 166667, 5 and 6 with 166666
```

The runs start from fixed seeds, so the counts repeat. Speeds depend on the computer.

## What is where

| File or folder | What is in it |
|---|---|
| `app/` | the phone app. Its rules are in `core.js` |
| `demo.html` | the demo, in one file that works offline |
| `film.html`, `ReliefSync_Film.mp4` | one camp day in 84 seconds |
| `ReliefSync_Slides.pdf` | the idea in 13 slides |
| `test-code/engine.js` | the stock rule, records, lost-phone closing and family check, with no dependencies |
| `test-code/t-*.mjs` | the tests |
| `test-code/results*.json` | the measured numbers used on this page |
| `index.html`, `slides.html`, `img/` | the project page and its pictures |

## Privacy

- The plan is to store a name, an age and the last 4 digits of a ration card. No full ID number.
- Everything in this repository is synthetic. It holds no real family's data.
- What you type in the demo stays in your browser.

## Sources

- Network after Cyclone Fani: [Damage, Loss and Needs Assessment, 2019](https://osdma.org/wp-content/uploads/2019/08/Cyclone-Fani-2019-Odisha-DLNA-Report.pdf), Government of Odisha with the World Bank, ADB and UN
- Yearly drill at Odisha's 909 cyclone and flood shelters: [state release, 19 June 2025](https://inpr.odisha.gov.in/sites/default/files/2025-06/News-OSDMA_19062025EEEE.pdf)
- Bounded counter: [Balegas and others, 2015](https://arxiv.org/abs/1503.09052)

## Team

Mitun S (lead, stock engine) · Arjhun VK (phone app) · Gururajan Giridharan (sync and audit) · Darshan Seenivasakumar (quality and field use)<br>
Sri Krishna College of Engineering and Technology, Coimbatore

<h1 align="center">ReliefSync</h1>
<p align="center"><b>Can five relief desks work with no signal and still not promise the same kit twice?</b><br>
Yes, if each phone may promise only its own share of the stock.</p>
<p align="center"><a href="https://mitun-s.github.io/reliefsync/demo.html">Try the demo</a> · <a href="https://mitun-s.github.io/reliefsync/film.html">Watch the film</a> · <a href="ReliefSync_Slides.pdf">Slides (PDF)</a> · <a href="test-code">Test code</a></p>

![The demo after a busy day with no network](img/demo.png)

## The problem, in four lines

- One day after Cyclone Fani, only **4 of 204** mobile stations in Puri city were working. Relief desks may have to run for days without a network.
- Each desk gives families a slip, and one store gives out the kits. When phones cannot talk, two desks can **promise the same last kit**.
- Offline apps that save now and sync later do not stop this. In our simulated camp days they promised too much **54.8%** of the time.
- ReliefSync splits the stock among the phones before the signal goes. In the same **1,000,000** simulated camp days, it never promised too much.

## Open ReliefSync

There is nothing to install and no account to make.

| What | Where | Time |
|---|---|---|
| **Demo** | https://mitun-s.github.io/reliefsync/demo.html | 1 minute |
| **Film of one camp day** | https://mitun-s.github.io/reliefsync/film.html | 84 seconds, no sound |
| **Slides** | [ReliefSync_Slides.pdf](ReliefSync_Slides.pdf) | 15 pages |

**To use the demo without internet:** choose **Code → Download ZIP** on this page, extract it, and double-click `demo.html`.

> The demo runs the same stock engine as the tests. It is not the finished phone app, which is [not built yet](#what-works-today-and-what-does-not). All families in it are made up.

## Try it, step by step

### 1. Try to break the stock limit

1. Press **Cut the network**.
2. Press **Give 10 slips** at any desk, as often as you like.
3. Look at the two bars. The usual app goes past the 50 kits in the store. ReliefSync stops.
4. When a desk reaches 0, press **Hand over 3** at another desk to move units to it.

In a hurry? **Show me a busy day** plays this for you. It ends with 66 promises from the usual app and 46 from ReliefSync, for 50 kits.

### 2. Check for the same family twice

Type two records and read the score. From 0.76 upwards, a person is asked to look at both. The app never refuses a family because of this score.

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
  S[Store<br/>counts the kits] -->|shares units| P1[Desk phone 1]
  S -->|shares units| P2[Desk phone 2]
  P1 -->|hands over units by QR code| P2
  P1 -->|slip| F[Family]
  P2 -->|slip| F
  F -->|slip for a kit| S
  P1 <-->|records| L[Camp laptop<br/>hotspot only]
  P2 <-->|records| L
  L --> O[Office copy<br/>daily report]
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

This assumes every slip from the lost phone is counted. The slips come from a numbered pad to make that possible.

## What works today, and what does not

| Part | Status | Evidence |
|---|---|---|
| Stock limit | Works: 0 failures in 1,000,000 simulated camp days | `results.json` → `stock` |
| Lost phone | Works: 0 failures in another 1,000,000 | `results-lost.json` |
| All phones end with the same records | Works: 1,000 of 1,000 random orders | `results.json` → `converge` |
| Changed or forged records are rejected | Works: 2,000 of 2,000 | `results.json` → `sign` |
| Finding a family registered twice | **Partly.** Found 293 of 300 planted repeats, but 79 of 372 flags were false alarms. Names were synthetic | `results.json` → `dup` |
| Speed | 61 ms to join 200 new records on a laptop. 10,000 at once took 2 s. **Not measured on a phone** | `results.json` → `routine`, `bench` |
| Phone app | **Not built.** The demo page shows only the rule | |
| QR scanning, camp hotspot, office copy | **Not built.** Hand-overs are tested in the engine, not with a camera | |
| Test with volunteers or in a camp | **Not done** | |
| Stopping a phone that someone has altered | **Not possible with this design.** The signature shows which phone wrote a false slip | |

**Planned tools:** SvelteKit and TypeScript for the app, IndexedDB for storage, Automerge for joining records, Ed25519 for signatures, FastAPI on the camp laptop, PostgreSQL in the office.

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
| `demo.html` | the demo, in one file that works offline |
| `film.html`, `ReliefSync_Film.mp4` | one camp day in 84 seconds |
| `ReliefSync_Slides.pdf` | the idea in 15 slides |
| `ReliefSync_Proposal.pdf` | an earlier, longer write-up, without the lost-phone comparison |
| `test-code/engine.js` | the stock rule, records, lost-phone closing and family check, with no dependencies |
| `test-code/t-*.mjs` | the tests |
| `test-code/results.json`, `results-lost.json` | the measured numbers used on this page |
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

Mitun S (lead, stock engine) · Arjhun VK (phone app) · Gururajan Giridharan (sync and audit) · Darshan Seenivasakumar (quality and field use)
Sri Krishna College of Engineering and Technology, Coimbatore

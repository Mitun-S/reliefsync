<h1 align="center">ReliefSync</h1>
<p align="center"><b>Can five relief desks work with no signal and still not promise the same kit twice?</b><br>
Yes, if each phone may promise only its own share of the stock.</p>
<p align="center"><a href="https://mitun-s.github.io/reliefsync/app/"><b>Open the phone app</b></a> · <a href="https://mitun-s.github.io/reliefsync/demo.html">Try the demo</a> · <a href="https://mitun-s.github.io/reliefsync/film.html">Watch the film</a> · <a href="ReliefSync_Slides.pdf">Slides (PDF)</a> · <a href="test-code">Test code</a></p>

![Six screens of the app: the form, the slip number, the slip check at the store with its two questions, sharing kits by QR code, the same-family check, and the second store phone taking over](img/app.png)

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
| 5. Collect | The store types the slip number and asks two things: the age of the family head and the family size. Each slip gives one kit | The answers are not on the slip, so a copied slip is not enough |
| 6. Check | Similar records get a score, and a person decides | Names are spelt in many ways, so software should not decide alone |
| 7. Close | If a phone is lost, its units freeze until the store counts its paper slips | Only the units that were truly unused go back to work. If the store phone is lost, a second store phone takes over |

```mermaid
flowchart LR
  S[Store<br/>counts the kits] -->|units, before the storm| P[Desk phones<br/>each has its own share]
  P -->|signed slip| F[Family] --> K[Store<br/>gives a kit]
  P -->|records, when phones meet| L[Camp laptop<br/>hotspot only] --> O[Office<br/>copy and daily report]
```

### How cheating is stopped

We changed the app of one desk ourselves. It had 10 kits and wrote 25 slips. In the older version the 15 extra slips came first, the store paid 10 of them, and **all 10 honest families were refused**. This is what we changed:

| Attack | What stops it |
|---|---|
| A made-up code for kits | Every code is signed with a key that cannot be copied out of the phone. Only phones that got their first kits from the store belong to the camp |
| A made-up slip number | A slip looks like **A14-RTLX**. Only that desk and the store can work out the 4 letters, with no signal |
| A copied slip | The letters also depend on the age and the family size, which are not on the slip. After 3 wrong answers the slip waits, and a person decides |
| A changed app writes extra slips | Slip numbers count up. A desk with 10 kits can only have slips 1 to 10, so slip 11 is refused |
| A changed app shares kits it never had | Each sharing code says how much the desk gave in all. The next phone refuses if that is more than it ever got |
| The same kits given to two desks | The store pays for each kit once. When records meet, two signed codes show who did it. **Until then this one can still happen** |

The store also keeps 2 of every 100 kits aside. A family that was refused by mistake gets one, and the reason is saved.

### What if a volunteer cheats?

A changed app is one problem. A volunteer with the normal app is another: they can write a real slip for a friend, or for a family that does not exist. So no single person decides any more.

1. **Village list.** Before the storm, the store phone loads a list of families: village, name, last 4 card digits, people. After the slip check, the store finds the family on it. Each family gets one kit, from whichever desk the slip came. This needs no signal and no joined records.
2. **Village checker.** A person the village knows sets a PIN. The app calls them if a family is not on the list, if the family size does not fit, for every help kit, and for 1 in 5 other slips by surprise. The desk cannot know which ones. If the checker does not know the family, there is no kit, and every later slip from that desk is checked.
3. **Village notice.** At the end of the day the store reads out who got a kit. A family that got nothing will speak up.

The list stays on the store phones. It is never part of a QR code.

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

This assumes every slip from the lost phone is counted. In the app the store sets a last time for those slips. Kits are freed only after that time, and only when every other desk has confirmed that it takes nothing more from the lost phone.

### Trying to cheat the app

20,000 random camps on the rules of the app itself, with restarts and lost phones that come back. In half of them one desk runs a changed app. In a third of them the store phone is lost and the second one takes over. Half of them use a village list and a checker.

| What was tried | Times | Got through |
|---|---|---|
| Camps where the store paid more slips than it had kits | 20,000 | **0** |
| False code for kits, for a lost phone or for a second store phone | 37,589 | **0** |
| Slip above the desk's share, from a changed app | 63,040 | **0** |
| Sharing kits it never had, from a changed app | 28,074 | **0** |
| Slip used a second time | 50,324 | **0** |
| Guessed slip number | 24,308 | 1 |
| Copied slip, with one guess at the two answers | 16,176 | 213 |
| Second store phone takes over, with one paper slip forgotten | 3,708 | all 3,708 noticed by the count |

**Honest families.** They asked 102,507 times. 2,601 had to wait until records were joined. Then 0 were refused, except in camps where a changed app gave the same kits twice: there 1,134 families were refused. Help kits are for these families. These small test camps keep only one, so not all of them got one.

A guess can be lucky: the age may be 2 years off, so one try at the 4 letters has about 1 chance in 21,000. After 3 wrong tries the slip waits.

In 200 of these camps the real browser signatures and QR texts were used. The others used a quick stand-in so that thousands of camps fit in a few minutes. We also switched off each protection in turn, and each time the test found the failure. Without the number limit, for example, 873 of 1,316 extra slips were paid (`results-app.json`).

### A copied slip, tested harder

The table above gives the thief one guess for each copied slip. The app allows three, so we ran 8,000 camps where the thief uses all of them. Then we tried a third question: the last 4 digits of the ration card.

| What the store asks | Copied slips tried | Got a kit |
|---|---|---|
| Nothing (this protection switched off, one try) | 312 | 299 |
| Age and family size, as in the app now | 6,559 | 203 |
| Card digits too (**not in the app yet**) | 6,562 | **40** |

All 40 belonged to families who gave no card digits. We guessed that 80 of 100 families give them, so the real number can be different. The new question refused no honest family in the test. A neighbour who knows the answers can still pass. Run it with `node t-copied.mjs` in `test-code`. Results: `results-copied.json`.

### A volunteer who cheats

4,000 random camps for the first three rows and as many for the last one. In each camp a volunteer with the normal app tries 10 false slips. "Before" was run on 200 camps each.

| What the volunteer does | False slips that got a kit, before | Now |
|---|---|---|
| Invents a family, or brings a friend from outside | all | **0 of 12,638** |
| Uses the name of a family that already got a kit | all | **0 of 12,397** |
| Uses the name of a listed family that stayed away | all | 226 of 12,802 |
| The cleverest way: only families that stayed away, with the right family size | 1,952 of 1,952 | 14,343 of 38,899 (37%) |

The hardest false slip uses a listed family that stayed away. It depends on how often the phone calls the checker. The app does this for 1 in 5 families, and 37 of 100 such slips got a kit. With 1 in 3 it was 20, and with 1 in 2 it was 11 ([results](test-code/results-checks.json), 300 made-up camps each). More checks make the queue longer, so we plan to let each camp choose.

The cleverest volunteer was caught in 3,530 of 4,000 camps, after about 4 false slips. If the checker also wrongly says yes to 1 in 5 strangers, 54% get through.

**The price.** With nobody cheating, the checker is called for 20 of 100 families on the list. No honest family was refused in those camps. In the camps with the cleverest volunteer, 2,986 of 209,092 honest families found their name already used and got a help kit. 69 got none, because the help kits had run out.

We assume that the checker knows every real family. If the volunteer, the store person and the checker cheat together, the app cannot stop them. This test uses real random keys, so a repeat gives slightly different counts. Results: `results-list.json`.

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

The check compares name, village, last 4 card digits, age and family size. Each match adds points and each mismatch takes some away ([Fellegi and Sunter's method](https://doi.org/10.1080/01621459.1969.10501049)). The points were learned on made-up camps and on real spellings of other words. The table comes from five other camps with 2,000 families each, scored once.

| | First version | Before we asked the village | Now |
|---|---|---|---|
| Of 100 warnings, right (precision) | 77 | 95 | **97** |
| Of 100 repeats, found (recall) | 98 | 96 | **99** |
| Both together (F1) | 0.86 | 0.95 | **0.98** |
| Found when a card number is missing | not measured | 71 of 88 | **85 of 88** |

These families are made up, and our own code decides how a name is misspelt. So we ran a harder test.

**With spellings typed by real people.** Google's [Dakshina](https://github.com/google-research-datasets/dakshina) word lists hold Indian words that native speakers typed in English letters, often in several ways. We picked 397 words that are common names, with 1,347 spellings. These names were kept out of the learning. Ages, cards and villages are still made up.

| Of 100 repeats, found | Hindi | Telugu | Bengali | Tamil | All |
|---|---|---|---|---|---|
| Before | 98 | 96 | 87 | 85 | 92 |
| Now | 99 | 98 | 97 | 96 | **98** |

Tamil and Bengali were weak, because our first sound rules were written by hand. So we learned new ones from other words in the same lists: a rule stayed if it brought spellings of one word closer and kept different words apart. "Murugan" and "Murukan" now count as the same name. The price is a few more wrong warnings: 20 of 1,191, before it was 11 of 1,113. A person still decides. We could not test Odia names, because the lists have none. We do not report accuracy: a check that never warns would already score 99.99%.

## What works today, and what does not

| Part | Status | Evidence |
|---|---|---|
| Stock limit | Works: 0 failures in 1,000,000 simulated camp days | `results.json` → `stock` |
| Lost phone | Works: 0 failures in another 1,000,000 | `results-lost.json` |
| All phones end with the same records | Works: 1,000 of 1,000 random orders | `results.json` → `converge` |
| False kit codes and false slips are refused | Works in the app and in the tests above. Names and slip records themselves are not signed | `results-app.json`, `results.json` → `sign` |
| Finding a family registered twice | Found 497 of 500 repeats with made-up names, and 1,171 of 1,200 with spellings typed by people | `results-match.json`, `results-names.json` |
| Phone app: slips, sharing by QR code, slip check at the store, help kits, lost phone, second store phone, village list and checker, joining records, same-family check | Works in a desktop browser at phone size, offline: all of about 190 checks passed, with a simulated camera. **Real phones not tested yet** | `t-app-ui.mjs`, `results-app.json` |
| Camp laptop, office copy | **Not built** | |
| Test with volunteers or in a camp | **Not done** | |
| Stopping a changed app | **Mostly.** Extra slips and kits it never had are refused. It can still give the same kits twice until records meet | `results-app.json` |
| Stopping a volunteer who writes slips for the wrong people | **Mostly.** Needs a family list and a checker the village trusts | `results-list.json` |

**Tools:** the app is plain JavaScript, keeps its records in the browser (IndexedDB), and uses two small QR libraries. Next come a camp laptop program (Python, FastAPI), and an office database (PostgreSQL). Codes are signed with ECDSA, which is built into the browser. Our early tests used Automerge to join records. The app does not need it, because every record has its own number and is never changed.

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
node t-app-rule.mjs 1 400    # random camps on the app's own rules, with cheating phones
node t-list.mjs 1 100        # a volunteer who writes real slips for the wrong people
node t-match.mjs             # same-family check on five camps
node t-app-rule.mjs 301 400 limit   # the same with one protection off: extra slips get paid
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

- The plan is to store a name, a village, an age, a family size and the last 4 digits of a ration card. No full ID number.
- Everything in this repository is synthetic. It holds no real family's data.
- What you type in the demo stays in your browser.

## Sources

- Network after Cyclone Fani: [Damage, Loss and Needs Assessment, 2019](https://osdma.org/wp-content/uploads/2019/08/Cyclone-Fani-2019-Odisha-DLNA-Report.pdf), Government of Odisha with the World Bank, ADB and UN
- Yearly drill at Odisha's 909 cyclone and flood shelters: [state release, 19 June 2025](https://inpr.odisha.gov.in/sites/default/files/2025-06/News-OSDMA_19062025EEEE.pdf)
- Bounded counter: [Balegas and others, 2015](https://arxiv.org/abs/1503.09052)
- Name spellings: [Dakshina v1.0, Roark and others, 2020](https://github.com/google-research-datasets/dakshina), CC BY-SA 4.0. The lists are not copied into this repository

## Team

Team codersnextDoor: Mitun S (team leader) · Gururajan Giridharan · Arjhun VK · Darshan Seenivasakumar · R. Shahanaa<br>
Sri Krishna College of Engineering and Technology, Coimbatore

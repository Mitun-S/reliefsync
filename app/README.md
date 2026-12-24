# ReliefSync phone app (Round 1 prototype)

Open **https://mitun-s.github.io/reliefsync/app/** in Chrome on an Android phone. Wait until the top says **Ready offline**. After that it works in flight mode.

Use made-up names only.

## The phone drill (about 30 minutes, 2 or more phones)

**Before you start:** open the link on each phone and wait for "Ready offline". Allow the camera when asked. Then turn on flight mode on every phone, and Wi-Fi off.

| Step | Do this | Write down |
|---|---|---|
| 1. Set up | Phone A: "This is the store phone", 20 kits. Phone B: a desk phone named Desk 1. With a third phone, add Desk 2 | |
| 2. Share | Phone B: **Get kits** and show the code. Phone A: **Share kits**, scan it, type 5. Phone B: **scan their code** | Both counts (should be 15 and 5). Did the scan work the first time? |
| 3. Reach the limit | Give 5 slips on Desk 1, then try a sixth | Does it refuse at 0? |
| 4. Scan twice | Phone A: Share kits, show the earlier code again. Scan it on Desk 1 | Is it refused? |
| 5. Same family | Give Lakshmi Das (card 4821, age 34, family of 4) a slip on one phone, and Laxmi Das (4821, 35, 4) on the other. Then **Join records** | Is the pair shown? What does the "Joined in ... ms" line say? |
| 6. Time it | One person gives 10 slips on the app, then 10 in a paper register | Seconds for each |
| 7. Break it | Try anything you like: refresh, close Chrome in the middle, wrong code | **Everything that went wrong** |

Take a photo of the two phones during step 2, and a screenshot of step 5. Keep faces out of the photos.

If a camera does not read a code, make the screen brighter, hold the phones about 20 cm apart, or use "Copy the code as text".

## What it does not do yet

- It does not stop someone who builds a false code on purpose.
- It has no "lost phone" screen. That rule is tested in `test-code`, not in the app.
- It does not print slips. The volunteer writes the number by hand.
- It was tested in a desktop browser at phone size. Real phones are checked in the drill above.

The two QR libraries inside are listed in [lib/LICENSES.txt](lib/LICENSES.txt).

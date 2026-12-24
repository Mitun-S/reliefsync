# ReliefSync phone app (Round 1 prototype)

Open **https://mitun-s.github.io/reliefsync/app/** in Chrome on an Android phone. Wait until the top says **Ready offline**. After that it works in flight mode.

Use made-up names only.

## The phone drill (about 30 minutes, 2 or more phones)

**Before you start:** open the link on each phone and wait for "Ready offline". Allow the camera when asked. Then turn on flight mode on every phone, with Wi-Fi off. If a phone opened the app before today, open the link once more with a signal so it gets the new version.

| Step | Do this | Write down |
|---|---|---|
| 1. Set up | Phone A: "This is the store phone", 60 kits, 3 village names. Phone B: a desk phone named Desk 1. With a third phone, add Desk 2 | |
| 2. Share | Phone B: **Get kits** and show the code. Phone A: **Share kits**, scan it, type 5. Phone B: **scan their code** and hold still for about 5 seconds | Both counts (should be 55 and 5). Did the scan work the first time? |
| 3. Slip and store | Give one slip on Desk 1 and write its number on paper. Phone A: **Collect a kit**, type the number. Type it a second time. Then change one letter | Does it say "Give 1 kit", "Already used" and "Wrong number"? |
| 4. Reach the limit | Give slips on Desk 1 until it shows 0 | Is the Give button gone? |
| 5. Same family | Phone A gives a slip to Lakshmi Das (card 4821, age 34, family of 4). Send 2 more kits to Desk 1, and give Laxmi Das (4821, 35, 4) a slip there. Choose the same village. Then **Join records** | Is the pair shown? What does the "Joined in ... ms" line say? |
| 6. Listening test | One person reads 10 invented names aloud with age, village and family size, **no card number**. Two people type them on two phones, without looking at each other. Then join records | How many of the 10 pairs does the app show? Any wrong pair? |
| 7. Time it | One person gives 10 slips on the app, then writes 10 in a paper register | Seconds for each |
| 8. Lost phone (3 phones) | Phone A: **A phone is lost**, choose Desk 1, "1 more minute". Follow the steps on the screen with Desk 2 | How many kits came back? |
| 9. Break it | Try anything you like: refresh, close Chrome in the middle, wrong code | **Everything that went wrong** |

For step 6, first share 10 more kits with the desk phone. Take a photo of two phones during step 2 and a screenshot of step 5. Keep faces out of the photos.

If a camera does not read a code, make the screen brighter, hold the phones about 20 cm apart, or press "Stop on this code" and "Next code". "Copy the code as text" is the last way out.

## How a false code or slip is stopped

- Every phone makes its own secret key the first time it opens. The key cannot be copied out of the phone.
- Each code that moves kits is signed with that key. Only phones that got their first kits from the store belong to the camp. Other codes are refused.
- A slip number looks like **A14-RTLX**. Only that desk and the store can work out the 4 letters, so the store can check a slip with no signal and without joining records first.
- The store accepts each slip once.

## What it does not do yet

- A volunteer who changes the app on their own phone could still write extra slips or pass on kits they do not have. The store refuses slips above the share it knows for that desk, and Totals shows a desk that goes below 0. A person can still be turned away because of it.
- Names and slip records are not signed one by one. Only the kits, lost-phone messages and slip letters are protected.
- If the store phone itself is lost, the camp must start again. A second store phone comes next.
- It does not print slips. The volunteer writes the number by hand.
- It was tested in a desktop browser at phone size. Real phones are checked in the drill above.

The two QR libraries inside are listed in [lib/LICENSES.txt](lib/LICENSES.txt).

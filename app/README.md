# ReliefSync phone app (Round 1 prototype)

Open **https://mitun-s.github.io/reliefsync/app/** in Chrome on an Android phone. Wait until the top says **Ready offline**. After that it works in flight mode.

Use made-up names only.

## The phone drill (about 30 minutes, 2 or more phones)

**Before you start:** open the link on each phone and wait for "Ready offline". Allow the camera when asked. Then turn on flight mode on every phone, with Wi-Fi off. If a phone opened the app before today, open the link once more with a signal so it gets the new version.

| Step | Do this | Write down |
|---|---|---|
| 1. Set up | Phone A: "This is the store phone", 60 kits, 3 village names, 0 help kits. Phone B: a desk phone named Desk 1. With a third phone, add Desk 2 | |
| 2. Share | Phone B: **Get kits** and show the code. Phone A: **Share kits**, scan it, type 5. Phone B: **scan their code** and hold still for about 5 seconds | Both counts (should be 55 and 5). Did the scan work the first time? |
| 3. Slip and store | Give one slip on Desk 1 and write its number on paper. Phone A: **Collect a kit**, type the number, the age and the family size. Do it a second time. Then try a new slip with wrong answers | Does it say "Give 1 kit", "Already used" and "Does not fit"? |
| 4. Reach the limit | Give slips on Desk 1 until it shows 0 | Is the Give button gone? |
| 5. Same family | Phone A gives a slip to Lakshmi Das (card 4821, age 34, family of 4). Send 2 more kits to Desk 1, and give Laxmi Das (4821, 35, 4) a slip there. Choose the same village. Then **Join records** | Is the pair shown? What does the "Joined in ... ms" line say? |
| 6. Listening test | One person reads 10 invented names aloud with age, village and family size, **no card number**. Two people type them on two phones, without looking at each other. Then join records | How many of the 10 pairs does the app show? Any wrong pair? |
| 7. Time it | One person gives 10 slips on the app, then writes 10 in a paper register | Seconds for each |
| 8. Lost phone (3 phones) | Phone A: **A phone is lost**, choose Desk 1, "1 more minute". Follow the steps on the screen with Desk 2 | How many kits came back? |
| 9. Lost store phone (3 phones) | Phone C: **This is the second store phone**, then **Show my code**. Phone A: **Second store phone**, scan it, show the copy. Collect one more slip on phone A and put A away. Phone C: **The store phone is lost**. First leave the last slip out, then type it | Does it notice the missing kit? Can phone C check slips after that? |
| 10. Village checker | Phone A: **Village list and checker**. A person who is not a desk volunteer types a name and a PIN. Paste 3 invented families, one on each line, like `Konark, Lakshmi Das, 4821, 4`. Give slips to one family on the list and to one that is not. Collect both | Does the app call the checker for the second one? What happens after "No, I do not know them"? |
| 11. Break it | Try anything you like: refresh, close Chrome in the middle, wrong code | **Everything that went wrong** |

For step 6, first share 10 more kits with the desk phone. Take a photo of two phones during step 2 and a screenshot of step 5. Keep faces out of the photos.

If a camera does not read a code, make the screen brighter, hold the phones about 20 cm apart, or press "Stop on this code" and "Next code". "Copy the code as text" is the last way out.

### Only one phone and a laptop?

Open the app on the laptop as the store and on the phone as Desk 1. The phone scans the laptop screen. If the laptop has a camera, it can scan the phone. This covers steps 1 to 4.

### Listening test over a call

1. Everyone opens the app and sets it up as a store with 60 kits and the villages Konark, Satapada and Penthakata.
2. One person reads 20 invented names, with an invented age, village and family size. **Nobody spells a name out.**
3. The others give one slip for each name, typing it as they hear it.
4. Each person opens **Totals** and presses **Save as a table (CSV)**. Compare how each name was typed.

## How cheating is stopped

- Every phone makes its own secret key the first time it opens. The key cannot be copied out of the phone.
- Each code that moves kits is signed with that key. Only phones that got their first kits from the store belong to the camp. Other codes are refused.
- A slip number looks like **A14-RTLX**. Only that desk and the store can work out the 4 letters.
- **The two questions.** The letters also depend on the age of the family head and the number of people. These are not on the slip, so a copied slip alone is not enough. The age may be up to 2 years off. After 3 wrong answers the slip waits until records are joined, and then a person decides.
- **The number limit.** Slip numbers count up. A desk with 10 kits can only have slips 1 to 10, so the store refuses slip 11, also when its letters are right.
- **The running total.** When a desk shares kits, its signed code also says how many it gave in all and how many slips it wrote. The next phone refuses if that is more than the desk ever got.
- **Every kit counts once.** If an altered phone gives the same kits to two desks, the store pays for them only once. When the records meet, the two signed codes show who did it.
- **Village list.** The store phone can load a list of families. Each family on it gets one kit, from whichever desk the slip came.
- **Village checker.** A person the village knows, with a PIN. The app calls them if a family is not on the list, if the family size does not fit, for help kits, and for 1 in 5 other slips by surprise. After one "I do not know them", every slip from that desk is checked.
- **Village notice.** The store phone lists who got a kit, village by village, to read aloud.
- **Help kits.** The store keeps 2 of every 100 kits aside. A family that was refused by mistake can get one, and the reason is saved.
- **Small batches.** The app suggests giving a desk 25 kits at a time, so one lost or altered phone can do less harm.

## If the store phone is lost

A second store phone takes a copy of the store phone by QR code, best every hour. The copy has no family names, and only that phone can read the secret part. To take over, count the kits in the room and type the paper slips collected since the last copy. With a village list, load the same file on both store phones, and type the list number too, like `A14-RTLX/37`. The app checks that **kits given + kits in the room = starting stock**. Slips can be checked again at once. Unshared kits come back after every desk confirms.

## What it does not do yet

- An altered phone can still give **the same kits twice** until records meet. The camp never goes over its stock, but some honest families of the next desk may be refused and need a help kit.
- A volunteer can still use the name of a listed family that stayed away, until a surprise check catches it. In our test 37 of 100 such slips got a kit. Without a list and a checker, all of them do.
- If the volunteer, the store person and the checker cheat together, the app cannot stop them.
- The list must be right. A family that is missing on it needs the checker.
- A neighbour may know the age and family size of someone whose slip was copied.
- If the store phone and the second store phone are both lost, the camp must start again.
- Names and slip records are not signed one by one. Only the kits, lost-phone messages and slip letters are protected.
- It does not print slips. The volunteer writes the number by hand.
- It was tested in a desktop browser at phone size. Real phones are checked in the drill above.

The two QR libraries inside are listed in [lib/LICENSES.txt](lib/LICENSES.txt).

# Break It

A minimal black-and-white puzzle app, built as a PWA so it installs to a phone's home screen and works offline.

## The games

**Carter, Stop Hiding My Stuff!**: a remake of Meowdoku where you hunt frying pans instead of cats.
Place one pan in every row, every column and every colour region. Pans never touch, not even diagonally.
Tap a square once for ✕, twice for a pan. Drag to mark ✕ on many squares.

- **Random level:** random size (5×5 to 9×9) and difficulty.
- **Custom level:** pick the grid size (5×5 to 10×10) and difficulty.
- **Stats:** levels played, plus average, fastest and slowest times, overall and by size and difficulty.
- **Puzzles:** generated on the device, always with exactly one solution, and graded by the deductions they need.

**Kelsey Blocked Me In Again!**: a car park jam puzzle (rebuilt on 2026-11-05; it used to be a sliding colour-block game).
Kelsey has boxed your red car in. Drag cars (2 squares long), trucks (3) and buses (4, on bigger car parks) to clear a path, then drive your car out through the gap in the right-hand wall. Vehicles only drive along their length, never sideways. One move is one vehicle driving any distance; a count at the top shows your moves, and the win card shows how close you came to the fewest possible. Undo and Restart sit at the top.

- **Levels:** generated on the device. Vehicles are scattered over the car park (65–75% full on 6×6, about 11 vehicles; 76–86% on 7×7 and 8×8), then a solver walks every arrangement they can reach and works out each one's fewest moves. The level starts from an arrangement with the wanted number of moves, so every level is solvable and its difficulty is measured exactly. Packed car parks (as 6×6 used to be) are so jammed that shuffling at random wins faster than thinking, so 6×6 now leaves more room to see who blocks whom.
  - **Easy:** 3–6 moves. **Medium:** 7–12 moves. **Hard:** 13–20 moves.
- **Best from here:** on Easy and Medium the count at the top also shows the fewest moves left from where the vehicles are now, so a good move lowers it and a wasted one doesn't. Hard leaves you to work it out.
- **Random level:** 6×6 Easy (1 in 5), Medium (2 in 5) or Hard (2 in 5), with a 7×7 now and then on Hard.
- **Custom level:** pick the difficulty and the size (6×6, 7×7 or 8×8).
- **Stats:** new for the car game (the old block game's stats were cleared), including how many levels you finished in the fewest moves.

**Folding Laundry**: mahjong solitaire (tile matching). Tiles show clothing (T-shirts, socks, underwear, trousers, dresses and caps) in six colours; a pair is the same item in the same colour.
Match pairs of identical free tiles to clear the board. A tile is free when nothing sits on top of it and its left or right side is open; blocked tiles look darker.

- **Deals:** built by lifting pairs of free tiles off a full layout, so every board can be cleared.
- **Difficulty:** Easy has two layers and every design is a single pair. Medium has three layers, and Hard stacks up to five; on both, each design appears four times, so matching the wrong two can bury tiles you need.
- **Board size:** Small (~36 tiles), Medium (~64) or Large (~96).
- **Stuck?** Undo, or shuffle the tiles that are left (the shuffle keeps the board clearable).

**Colour Links**: join the dots (replaced Protect My Garlic! on 2026-11-26).
Join each pair of matching dots with a path that moves up, down, left and right. Paths can't cross or share a square, and together they must cover the whole board. Drag from a dot to draw, or from the middle of a path to redraw it from there. Drawing over another path cuts it short, and it comes back if you back off. A count at the top shows pairs joined (like 3/7). Undo and Restart sit at the top.

- **Levels:** generated on the device. The board is carved into snaking paths that never run alongside themselves, and a solver counts the ways to join the dots. While it finds a second answer, a path is split where the two answers differ, until only one answer is left. So every level can be solved by reasoning.
- **Difficulty:** fewer pairs means longer, harder paths (Easy about one pair per row, Hard about three fewer). Of several candidates, Medium and Hard keep the one the solver worked hardest on.
- **Sizes:** 5×5 to 9×9, with up to nine colours. 10×10 was tried, but with nine colours it almost never comes out with only one answer.
- **Random level:** any difficulty, with a bigger board now and then. **Custom level:** pick the size and difficulty.

**No-Guess Mines**: minesweeper without luck (added 2026-11-26).
The game opens a safe area to start from. Tap to dig, hold a square (or switch to Flag at the top) to flag it, and tap a number whose mines are all flagged to open its other neighbours. Number squares are coloured from green (1) to red (4) and beyond; hidden squares are slate blue. A count at the top shows flags placed out of mines. Digging a mine shows a Boom card: take it back and carry on, or start a new level. Taken-back slips are counted in the stats.

- **Levels:** a logic solver plays every board from the opening area before you see it, and boards it can't clear without guessing are thrown away. It uses simple steps (a number's mines all found, or all its hidden squares must be mines) and paired steps (comparing two overlapping numbers).
- **Difficulty:** kept light so games are quick but still need thought (eased on 2026-11-26). Easy 12% mines. Medium 15%, needing at least 1 paired step. Hard 18%, needing at least 2.
- **Sizes:** 6×8, 7×9, 8×10 and 9×11, upright for a phone. Random levels: Easy mostly 6×8, Medium mostly 7×9, Hard mostly 8×10, each with a bigger board now and then.
- **Random level:** any difficulty, with a bigger board now and then. **Custom level:** pick the size and difficulty.

**Babas Game**: Klondike solitaire.
Tap the deck to turn cards over. Tap a card to send it to the best place, or drag it. Undo is included, and the game finishes itself once every card is face up. Cards use two palette colours to match red and black suits: hearts and diamonds are red, spades and clubs blue.

- **Random deal:** draw 1 or 3 with unlimited passes, always winnable. A solver checks each deal first.
- **Custom deal:** pick draw 1 or 3, unlimited, 3 or 1 passes through the deck, and always-winnable or any deal.
- **Landscape:** turn the phone sideways while playing and the stock and waste move to the left, the foundations to a 2×2 block on the right, and the columns get the full height. Every other screen stays upright where the phone allows it.

**Gedos Game**: Hola, with only sevens wild.
Play 1 v 1 against Gedo, or 2 v 2 with Gedo as your partner against Kelsey and Carter. Players sit around the table, each played card lands in the middle in front of whoever played it, and the cards each player wins pile up face down beside them. Only a card of the led rank, or a seven, takes a trick over. After each round the leader takes the trick or fights on. Aces and tens score 10, the last trick of each hand scores 10, and taking every trick (a Hola) scores 170.

- **Custom game:** pick 1 v 1 or 2 v 2, a target of 150, 300 or 500, and a difficulty.
- **Difficulty:** Easy players are careless, Medium players fight for points and feed their partner, and Hard players also remember every card played.

Each game's menu opens with a small preview of the game.

**Cleaning Up**: a remake of Loop Sort.
Trucks are parked around a closed track, each holding a mix of coloured cubes. Tap a truck to send its top cube (the one nearest the track) onto the track. The cube rides round and drops into the first truck it reaches that is empty, or has the same colour on top, and has room. It skips its own truck on the first lap. A truck filled with one colour drives away. Cubes visibly slide out of trucks onto the track and into the truck they land in. Sort every truck to win. Only a few cubes may be on the track at once, and cubes with nowhere to go keep using that space; if it's full of them you're stuck. The only button is Restart, and a count at the top (like 2/6) shows cubes on the track out of the most allowed.

- **Tracks:** every level's track is a new shape, traced around a random blob of cells, with plenty of corners.
- **Levels:** a solver proves each level can be sorted, playing within the track limit. The number of trucks and colours varies from level to level, and now and then you get a much bigger one. There are six colours, so past six truckloads a colour fills two trucks.
  - **Easy:** 3–6 truckloads, 1–2 empty trucks, up to 7 cubes on the track. Forgiving.
  - **Medium:** 4–7 truckloads, 0–1 empty trucks, 6 cubes on the track.
  - **Hard:** 5–8 truckloads, 0–1 empty trucks, 5 cubes on the track, and hidden cubes always on. Hard levels are chosen against a "sensible" test player who always prefers taps that land straight away. When roof colours are on, Hard looks for levels where that player gets stuck about 60% of the time, so the obvious move is often a trap.
- **Obstacles (optional):**
  - **Roof colours:** a truck with a coloured roof only takes that colour. They turn up occasionally, about half of random Hard levels.
  - **Ice:** iced trucks are stuck until enough trucks have been sorted.
  - **Hidden:** hidden trucks only show their top cube; once a cube has been seen it stays visible.

**Balance Priorities**: balance a scale.
A handful of blocks, shaped like Tetris pieces, sit in a tray. Put every one of them on the scale so it balances. Each side has three spots, at distances 1, 2 and 3 from the pivot (shown by dots under the beam), and each spot holds one block. A block weighs its number of squares. The beam tips a fixed amount toward the heavier side and sits level when balanced, so it tells you which way you're off. At the top, two numbers (left : right) add up each side's weight × distance. The tray of unplaced blocks sits above the scale. Tap a block, then a spot; tap a placed block to move or swap it, or tap the tray to send it back. Undo and Restart sit at the top.

- **Levels:** every level is generated on the device and has exactly one answer. The generator tries every layout; the mirror image, and swapping two blocks of the same weight, count as the same answer.
- **Difficulty:** Easy has 3 blocks (now and then 4), Medium 4 or 5, and Hard 6, filling every spot, with weights close together.
- **Random level:** any difficulty, mostly Medium or Hard. **Custom level:** pick the difficulty.

**Watering the Garden**: turn the pipes (added 2026-11-27).
The garden is tiled with pipe pieces: ends, straights, bends and tees. Water flows from the tap through any pipes that meet. Tap a pipe to turn it a quarter turn clockwise, and hold one to lock it (hold again to unlock). Every pipe must fill with water and no end may be left open, leaking; every end piece is a plant, and it flowers once the water reaches it. Pipes never form a loop. A count at the top shows plants watered (like 9/17). Undo and Restart sit at the top.

- **Levels:** generated on the device. A random tree of pipes is grown over the garden and the pieces are turned at random. A solver then works the level out using only moves it can prove; where it gets stuck, the tree is changed there (one pipe moved) and solved again. So every level has exactly one answer, reachable by reasoning.
- **Difficulty:** graded by the hardest kind of step the solver needed. Easy: each pipe follows from its neighbours (it can't point at a wall or a closed side). Medium: also no loops and no group of pipes sealed off from the rest. Hard: also thinking a move ahead (trying a pipe one way and seeing it fail), and of several candidates the one needing the most of those is kept.
- **Sizes:** 5×5 to 9×9. **Random level:** any difficulty, with a bigger garden now and then. **Custom level:** pick the size and difficulty.

**Word Chain**: change one letter at a time (added 2026-12-22).
Get from the top word to the bottom word. Each blank takes a word that changes exactly one letter of the word above, with the other letters staying in place, and the last blank must also be one letter from the bottom word. Type on the on-screen keyboard (a hardware keyboard works too). Copy puts the word above into the blank so you only change one letter; tap a letter to change just that one. The letter each step changed turns green, a word not in the list turns red, and a red link marks two words more than one letter apart. Hint fills in a word that still leads to the end, keeping as many of yours as it can. Hint and Clear sit at the top.

- **Words:** from SCOWL (a free English word list graded by how common words are), built into `games/chain/words.js` by `tools/build-words.js`. Starts and ends are very common words, never plurals or past tenses; the game's own answers use common words; less common ones are still accepted when typed. Rude words are never used in a puzzle or a hint.
- **Levels:** generated on the device. The number of blanks is always the fewest steps the change can take, so every answer is as short as possible.
- **Difficulty:** Easy 2 blanks, Medium 3, Hard 4. **Letters:** 3, 4 or 5. **Random level:** 4 letters, any difficulty. **Custom level:** pick both.

**Sink the Fleet**: find and sink the hidden ships, against the computer or a friend (added 2026-12-22).
Each side hides a fleet on a grid (10×10 with ships of 5, 4, 3, 3 and 2, or 8×8 with 4, 3, 3 and 2). Ships lie straight and never overlap. Take turns firing at the other side's big grid: a miss is a dot, a hit turns orange, and a sunk ship turns red. Your fleet sits at the top with the other side's shots on it, and their waters below. Above the boards, two rows of bars show each side's ships, longest first, with sunk ones hollow (yours in their own colours). Before the battle, Shuffle for a new layout, or tap a ship, then a square to move it, and tap it again to turn it.

- **The computer:** Easy fires at random and follows up hits about half the time. Medium hunts on a checkerboard (every ship is at least 2 long) and works along a line of hits. Hard counts every way each ship still afloat could lie and fires where the most cross, weighting squares next to hits. On a 10×10 grid it takes about 67, 51 and 45 shots to sink a fleet.
- **Against a friend:** connect in Settings (see Race a friend). On your pick, Battle your friend sends a challenge; it pops up on their phone like any pick. Both place a fleet and tap Ready; the challenger fires first. Each phone answers the shots at its own fleet, so neither phone sees the other's ships until the end, when both fleets are shown. A battle is saved, so either player can leave and come back (moves made meanwhile wait for them); Give up ends it. The winner goes into the session score, and picks carry on alternating.
- **Stats:** wins and losses, win rate, fewest and average shots, hit rate, and wins against each opponent.

, Vivid (`js/colours.js`, since 1.29.0): the original colours made brighter, with near-duplicates swapped for pink, purple, sky blue and brown, so every pair is clearly different. Card suits, Mines numbers and the garden keep their own colours. [docs/colours.md](docs/colours.md) lists every scheme considered, with scores and how to change it.

An unfinished game saves itself whenever you leave it: the back arrow, switching apps, or closing the app. That game's page then shows a Continue button. Starting a new game replaces the saved one. If the app reloads mid-game (the phone reopening it, or an update), it picks up the same game; a finished game reloads to that game's menu. App updates wait until you leave the game on screen.

The card that pops up when a game ends ignores taps for a moment, so a quick second tap on the winning move can't start a new level by accident (the race invite does the same). When you finish a level, the card that pops up has a small **See board** button in its corner: it tucks the card away to a **Show result** button so you can study the finished board, and tapping that brings the card back.

No game has a countdown timer. Each one shows how long you've been playing, which feeds your stats.

**Race a friend** (added 2026-12-05): two phones play the same level and compare times.
- **Connect:** in Settings, one phone taps **Host** and shows a 4-letter code; the other types the code and taps **Join**. Both phones need to be online; Wi-Fi or cell data both work. Messages go through two free public MQTT servers at once, HiveMQ's and EMQX's (no account, no daily limit), with the code as the topic; if one is down the other carries on. Anyone who guessed the code could see the levels, and the free servers make no uptime promise. The phones stay connected until either one taps Disconnect, even if the app is closed and reopened; a phone that was asleep catches up on what it missed, because the servers hold its messages. (An earlier version used ntfy.sh, which allows 250 messages a day per internet address; phones on cell data share addresses with many strangers, so it often ran out.)
- **Picking:** picks alternate, starting with the host. On your pick, start any puzzle (any game except Gedos Game; Sink the Fleet has its own Battle your friend button) as usual and your friend gets the exact same level. It pops up in the middle of their screen with **Play** and **Not now**; after Not now, the home screen keeps a Play link for it. Picks alternate however the race ends. The home screen shows a quiet line saying whose pick it is.
- **Results:** each phone times itself with the game's usual timer, so it doesn't matter who starts first. When you finish, the win card in the middle of the screen shows who won, both times (your friend's appears as soon as they finish), the score for this session (races won by each of you since connecting) and the buttons for whoever's turn it is: the picker gets **Pick the next level** (or Choose another game); the other player sees a waiting note, which turns into **Play your friend's pick** as soon as it arrives. The home screen line shows the session score too. Leaving a race level before finishing counts as giving up, and your friend is told; if you both give up, nobody scores.
- Playing your friend's level replaces your own unfinished game of the same kind, like starting any new game.

**Settings**
- **Theme:** Night (black with white accents) or Day (the reverse).
- **Play-time limit (optional):** when it runs out you are sent back to the main menu. The game in progress is saved, and a Continue button appears on that game's page.

## Run locally

No build step. Any static server works. On Windows with no Node or Python:

```
powershell -ExecutionPolicy Bypass -File tools/serve.ps1
```

Then open http://localhost:8000.

## Deploy to GitHub Pages

1. Create a repo on GitHub, then push this folder:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages**. Set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, then save.
3. Open `https://<you>.github.io/<repo>/` on your phone.
   - **iPhone (Safari):** tap Share, then **Add to Home Screen**.
   - **Android (Chrome):** open the menu and choose **Install app**.

## Adding a game

1. Create `games/<id>/index.js` that exports `mount(el, parts, query)`. It can return `{ unmount }`.
2. Register it in `js/games.js`.
3. Add its files to `FILES` in `sw.js` so it works offline.
4. Call `playtimer.start()` while the game is being played, so the play-time limit counts it.
5. For racing a friend (puzzles only): on mount use `race.take(id, query)` as the saved game when not resuming, call `race.share(id, snapshot)` with the fresh save object when a new level starts, and `race.finish(id, seconds)` on a win. See `js/race.js`.

App icons: `icons/icon.svg` is the source (Hugeicons Pan, white on black). The PNGs are rendered from it.

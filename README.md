# best-repo-ever baby!!!


## 🛍️ Place Value Boutique (grade 3 math game)

A shopping-themed iPad game for practising **place value up to 1,000**. It lives in [`docs/`](docs/) and runs as a Home Screen web app. There's nothing to install from the App Store, it works offline, and progress is saved on the iPad.

### The stores
| Store | Skill |
|---|---|
| 🎉 Party Pack Shop (test practice, at the top of the mall) | Chapter 5, Multiplication and Division, matching the book. Level 1 teaches each idea step by step: equal groups (count the groups, add the equal groups, "3 groups of 5 = 15", 3 × 5 = 15), arrays by rows and by columns (3 × 5 = 5 × 3), multiplying by 1 and by 0, sharing equally (tap Share to deal one into each group, then 12 ÷ 3 = 4 and Check! with ×), repeated subtraction (12 − 4 − 4 − 4 = 0, so 12 ÷ 4 = 3), and stories ("Is this a multiplication or a division problem?"). Level 2 is the book's "Let's Practise" on her own: missing numbers with pictures and arrays, "4 threes = __ + __ + __ + __", "Which set does not belong?", "Is this sentence correct?" (like the Math Journal). Level 3 (test style): mostly Lesson 3 word problems (choose × or ÷, write the sentence, answer) with bigger numbers, mixed with the other kinds |
| 🎁 Gift Card Desk | Chapter 3, Subtraction up to 1000, matching the book (Lessons 2–4). Level 1 teaches it step by step: "Can you take away 8 ones from 2 ones?", regroup by tapping a $10 or $100 on the money chart, "4 tens 2 ones = 3 tens 12 ones", subtract each column, then **Check!** by adding. Written the book's way: cross out the digit that gives 1 and write the new number above; a small 1 in front of the digit that gets 10. Level 2 regroups once on her own, plus "Regroup: what are the missing numbers?"; Level 3 regroups twice, with word problems and "True or false? Use addition to check"; Level 4 adds zeros in the tens (Lesson 5) and missing-digit puzzles |
| 🧾 Receipt Counter | Chapter 2, Addition up to 1000. Level 1 teaches the book's method step by step (add the ones, regroup, add the tens, …) with hints that teach rather than tell. Levels 2–4 are on her own: regrouping in ones or tens, then both plus word problems (including "fewer than" traps), then missing-digit puzzles |
| 📊 Bar Model Boutique | Chapter 4 Lesson 3, Comparing Two Sets. Level 1 teaches the book's steps: "Who has more?", the two-bar model (known set on top, ? below, the difference marked), "Do you add or subtract?", the number sentence, the answer sentence, then Check! with the opposite operation. Level 2: choose + or − on her own, and "Which bar model matches the story?". Level 3 (test style): solve with no help, mostly the tricky reversed wording ("300 is 126 more than Store B"), plus "Is the answer correct?" |
| 🎀 Display Window | Patterns that add **and subtract** (Chapter 2 Lesson 5, Chapter 3 Lesson 6). Level 1 teaches how to find the pattern: "Is this pattern increasing or decreasing?", "Each number is __ less than the number before it" on the book's number line, the pattern rule ("Start at 96, and subtract 2 each time"), then continue it; plus SET / REPEAT / ADD or SUBTRACT / OUTPUT code step by step. Level 2: missing numbers (including at the start, working backwards) and story problems; Level 3: shapes and code ("Leo writes code for…", "set the starting value to __") |
| 💳 Cash Register (archived) | Build a price with $100 bills, $10 bills and $1 coins on a place value mat, plus "no $100 bills" challenges (pay $167 with 16 tens and 7 ones) |
| 🔍 Price Tag Detective | Value of a digit, which digit is in a given place, the value of the digit in a place, and matching money on a mat to a price |
| 🏷️ Tag Maker (archived) | Word form ↔ standard form ↔ expanded form ↔ unit form ("3 hundreds, 4 tens, 2 ones", sometimes out of order) |
| ⚖️ Best Deal | Compare numbers with <, > and =; the most or least of three; which price is greater than a given one |
| 🎯 Round-It Sale | Round to the nearest 10 or 100 using a number line; which price rounds to a given number; estimate a total by rounding |
| 🏦 Change Machine | Regrouping (10 ones = 1 ten, 10 tens = 1 hundred), counting piles of more than 9, and "which shows the same amount" |
| 📿 Letter Bead Bar | Weekly spelling words: hear the word in a sentence, spell it with letter beads. Includes a practice test like the real one. Grown-ups can edit the word list |
| 🛎️ Open for Business | In My Boutique: stock shelves with items bought in the Sparkle Shop (90+ items), then sell them to customers by making change: subtraction from $20/$50, from $100s, then two-item orders paid with $500 or $1,000 |

So she can't memorize the questions, every question type has three wordings (each recorded), items come from the whole mall (120+ things), each spelling word has three sentences, the Receipt Counter has 18 shopping stories, and 36 customers visit the boutique.

Archived stores are hidden from the mall but their code stays: to bring one back, remove its id from the archive line in `docs/app.js`. The store for an upcoming test gets a big card at the top of the mall: that is `FOCUS` in `docs/app.js` (set it to `null` to go back to the normal grid).

Each round has 5 questions. In the Chapter 2 stores, she moves on from the guided "Learn" level only after 5 problems in a row with every step right the first time, and drops back to it after 3 misses in a row. A wrong answer gets a hint, and a second wrong answer shows a worked explanation. Each store adapts: 2-digit prices, then 3-digit, then "tricky" prices with zeros and look-alike digits. It moves up after 5 first-try answers in a row and steps back after 3 misses in a row. Coins earned buy decorations for her own boutique. A 🔒 Grown-ups page (behind a times-table question) shows accuracy per skill and lets you set levels.

### Put it on the iPad
1. In GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and the `/docs` folder, then save. (Merge this branch into `main` first.)
2. After a minute the game is at `https://ssommerv.github.io/best-repo-ever/`.
3. On the iPad, open that link in **Safari**, tap **Share → Add to Home Screen**.

### Run it locally
```sh
cd docs && python3 -m http.server 8000   # then open http://localhost:8000
```
It's plain HTML/CSS/JS with no build step.

### Recorded voice
Questions, spelling dictation and cheers are spoken in a recorded ElevenLabs voice ("Brittney"). Clips live in `docs/audio/`. A question is a recorded line plus a recorded price (e.g. "Round this price to the nearest ten:" + "two hundred forty-eight dollars."), joined with the silence trimmed. Anything not recorded, like a custom spelling word, falls back to the device's built-in voice.

To record new lines (for example after changing `SPELL_DEFAULT` in `docs/app.js` for a new weekly list):
```sh
ELEVENLABS_API_KEY=sk_... python3 tools/voice/generate.py --dry-run   # shows how many credits it will use
ELEVENLABS_API_KEY=sk_... python3 tools/voice/generate.py             # records only new or changed lines
NODE_PATH=$(npm root -g) node tools/voice/manifest.js                 # rebuilds docs/audio/manifest.json (needs Playwright)
```
The API key is only read from the environment and is never stored in the repo.

'use strict';
(() => {
  const APP_VERSION = '21 (Dec 1, 2026)';

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const money = (n) => '$' + n.toLocaleString('en-US');
  const digitsOf = (n) => ({ h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 });

  const PLACE = {
    h: { name: 'hundreds', one: 'hundred', mult: 100, bill: '$100 bill' },
    t: { name: 'tens', one: 'ten', mult: 10, bill: '$10 bill' },
    o: { name: 'ones', one: 'one', mult: 1, bill: '$1 coin' },
  };
  const unit = (count, p) => `${count} ${count === 1 ? PLACE[p].one : PLACE[p].name}`;
  const placesFor = (n) => (n >= 100 ? ['h', 't', 'o'] : ['t', 'o']);

  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function words(n) {
    if (n === 0) return 'zero';
    if (n === 1000) return 'one thousand';
    const parts = [];
    const h = Math.floor(n / 100), r = n % 100;
    if (h) parts.push(ONES[h] + ' hundred');
    if (r) parts.push(r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''));
    return parts.join(' ');
  }

  const ITEMS = [
    ['🎒', 'backpack'], ['👟', 'sneakers'], ['🎀', 'hair bow'], ['🧁', 'fancy cupcake'], ['🦄', 'unicorn plush'],
    ['👗', 'party dress'], ['🕶️', 'sunglasses'], ['🎧', 'headphones'], ['📚', 'book set'], ['🛼', 'roller skates'],
    ['🎨', 'paint set'], ['🧸', 'teddy bear'], ['👑', 'sparkly tiara'], ['🐱', 'kitten plush'], ['🎮', 'video game'],
    ['💍', 'ring'], ['🌻', 'flower pot'], ['🪁', 'kite'], ['🎹', 'keyboard'], ['⌚', 'watch'], ['👒', 'sun hat'],
    ['🧣', 'scarf'], ['👜', 'purse'], ['🐠', 'fish tank'], ['🚲', 'bike'], ['🎂', 'birthday cake'], ['🪀', 'yo-yo'],
    ['🖍️', 'crayon box'], ['🏀', 'basketball'], ['🩰', 'ballet shoes'], ['📷', 'camera'], ['🛹', 'skateboard'],
  ];
  // Everything in the mall: the classic list plus every shop item (MERCH is defined further down).
  let ALL_ITEMS = null;
  const itemPool = () => ALL_ITEMS || (ALL_ITEMS = [...new Map([...ITEMS.map(([emoji, name]) => [emoji, name]),
    ...MERCH.map((m) => [m.e, m.name.toLowerCase()])].map(([emoji, name]) => [name, { emoji, name }])).values()]);
  const item = () => pick(itemPool());
  const items = (k) => shuffle(itemPool()).slice(0, k);

  // ---------- Levels ----------
  const LEVELS = {
    1: { label: '2-digit prices', short: 'Up to $99' },
    2: { label: '3-digit prices', short: 'Up to $999' },
    3: { label: 'Tricky prices', short: 'Zeros & look-alikes' },
  };
  function price(level) {
    if (level <= 1) return rand(10, 99);
    if (level === 2) return rand(100, 999);
    const r = Math.random(), h = rand(1, 9);
    if (r < 0.25) return h * 100 + rand(1, 9);        // 305
    if (r < 0.45) return h * 100 + rand(1, 9) * 10;   // 340
    if (r < 0.52) return h * 100;                     // 300
    if (r < 0.75) {                                   // look-alike digits
      const d = rand(1, 9), e = rand(0, 9);
      return pick([d * 100 + e * 10 + d, d * 110 + e, d * 111]);
    }
    return rand(100, 999);
  }

  // Unique numeric choices built from likely mistakes, topped up with nearby numbers.
  function numChoices(ans, cands, fmt = money, count = 4) {
    const set = new Set([ans]);
    for (const c of shuffle(cands)) {
      if (set.size >= count) break;
      if (Number.isInteger(c) && c > 0 && c < 10000 && !set.has(c)) set.add(c);
    }
    let guard = 0;
    while (set.size < count && guard++ < 100) {
      const c = ans + pick([-100, -10, -1, 1, 10, 100]) * rand(1, 3);
      if (c > 0 && !set.has(c)) set.add(c);
    }
    return shuffle([...set]).map((v) => ({ value: v, label: fmt(v) }));
  }
  function strChoices(ans, cands, count = 4) {
    const set = new Set([ans]);
    for (const c of shuffle(cands)) {
      if (set.size >= count) break;
      if (c && !set.has(c)) set.add(c);
    }
    return shuffle([...set]).map((v) => ({ value: v, label: v }));
  }

  // ---------- Visual building blocks ----------
  const BILL = { h: { cls: 'b100', label: '$100' }, t: { cls: 'b10', label: '$10' }, o: { cls: 'c1', label: '$1' } };
  const billHTML = (p, extra = '') => `<span class="money ${BILL[p].cls} ${extra}"><span>${BILL[p].label}</span></span>`;

  function priceTag(n, hl) {
    const d = digitsOf(n);
    const digits = placesFor(n).map((p) => `<span class="dg ${hl === p ? 'hl hl-' + p : ''}">${d[p]}</span>`).join('');
    return `<div class="tag"><span class="tag-hole"></span><span class="tag-dollar">$</span>${digits}</div>`;
  }

  function pvChart(n, hl) {
    const d = digitsOf(n);
    const cols = placesFor(n).map((p) => `
      <div class="pv-col pv-${p} ${hl === p ? 'is-hl' : ''}">
        <div class="pv-head">${PLACE[p].name}</div>
        <div class="pv-digit">${d[p]}</div>
      </div>`).join('');
    return `<div class="pv-chart">${cols}</div>`;
  }

  // A place-value mat with bills stacked in columns.
  function matHTML(counts, places, interactive = false) {
    return `<div class="mat ${interactive ? 'mat-live' : ''}">${places.map((p) => {
      const n = counts[p] || 0;
      const bills = Array.from({ length: n }, () => interactive
        ? `<button class="mat-bill" data-p="${p}" aria-label="Remove ${PLACE[p].bill}">${billHTML(p, 'sm')}</button>`
        : billHTML(p, 'sm')).join('');
      return `<div class="mat-col pv-${p}">
        <div class="pv-head">${PLACE[p].name}</div>
        <div class="mat-body">${bills || '<span class="mat-empty">empty</span>'}</div>
        <div class="mat-count">${n}</div>
      </div>`;
    }).join('')}</div>`;
  }

  function numberLine(n, low, high) {
    const W = 640, H = 130, pad = 44;
    const x = (v) => pad + ((v - low) / (high - low)) * (W - 2 * pad);
    const step = (high - low) / 10;
    let ticks = '';
    for (let i = 0; i <= 10; i++) {
      const v = low + i * step, big = i === 0 || i === 5 || i === 10;
      ticks += `<line x1="${x(v)}" x2="${x(v)}" y1="${big ? 70 : 78}" y2="${big ? 100 : 92}" class="nl-tick ${i === 5 ? 'mid' : ''}"/>`;
      if (big) ticks += `<text x="${x(v)}" y="122" class="nl-label ${i === 5 ? 'mid' : ''}">${v.toLocaleString('en-US')}</text>`;
    }
    const nx = x(n);
    return `<svg viewBox="0 0 ${W} ${H}" class="nl" role="img" aria-label="Number line from ${low} to ${high} showing ${n}">
      <line x1="${pad - 16}" x2="${W - pad + 16}" y1="85" y2="85" class="nl-axis"/>
      ${ticks}
      <g class="nl-marker">
        <rect x="${nx - 34}" y="12" width="68" height="34" rx="12"/>
        <text x="${nx}" y="36">${n.toLocaleString('en-US')}</text>
        <path d="M${nx - 8} 46 L${nx + 8} 46 L${nx} 56 Z"/>
        <circle cx="${nx}" cy="85" r="9"/>
      </g>
    </svg>`;
  }

  // ---------- Games ----------
  function compareExplain(a, b) {
    if (a === b) return `${money(a)} and ${money(b)} are exactly the same!`;
    const places = Math.max(a, b) >= 100 ? ['h', 't', 'o'] : ['t', 'o'];
    const da = digitsOf(a), db = digitsOf(b), same = [];
    for (const p of places) {
      if (da[p] !== db[p]) {
        const lead = same.length ? `Same ${same.join(' and ')}. ` : '';
        return `${lead}Look at the <b>${PLACE[p].name}</b>: ${da[p]} is ${da[p] > db[p] ? 'more' : 'less'} than ${db[p]}. So ${money(a)} ${a > b ? '&gt;' : '&lt;'} ${money(b)}.`;
      }
      same.push(PLACE[p].name);
    }
    return '';
  }

  function closeTo(a, level) {
    const d = digitsOf(a), three = a >= 100, cands = [];
    if (three) {
      cands.push(d.h * 100 + d.o * 10 + d.t);
      if (d.t) cands.push(d.t * 100 + d.h * 10 + d.o);
      cands.push(d.h * 100 + ((d.t + rand(1, 4)) % 10) * 10 + d.o);
      cands.push(d.h * 100 + d.t * 10 + ((d.o + rand(1, 8)) % 10));
    } else {
      cands.push(d.o * 10 + d.t);
      cands.push((((d.t - 1 + rand(1, 3)) % 9) + 1) * 10 + d.o);
      cands.push(d.t * 10 + ((d.o + rand(1, 8)) % 10));
    }
    const ok = cands.filter((c) => c !== a && (three ? c >= 100 && c <= 999 : c >= 10 && c <= 99));
    if (ok.length && Math.random() < 0.75) return pick(ok);
    let b;
    do { b = price(level); } while (b === a);
    return b;
  }

  const expParts = (n) => { const d = digitsOf(n); return [d.h * 100, d.t * 10, d.o].filter((v) => v); };
  const joinParts = (arr) => arr.filter((v) => v).join(' + ');

  // Each question type has three wordings, each with its own recorded voice line,
  // so practicing a lot doesn't mean hearing the same sentence over and over.
  const variant = (list) => list[Math.floor(Math.random() * list.length)];
  const plain = (html) => html.replace(/<[^>]+>/g, '');
  const ONES_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const unitList = (h, t, o, order = ['h', 't', 'o']) => order.map((p) => unit({ h, t, o }[p], p)).join(', ');

  // A few 3-digit prices close to n that are easy to mix up with it.
  function lookAlikes(n) {
    const d = digitsOf(n), out = new Set();
    const add = (h, t, o) => { const v = h * 100 + t * 10 + o; if (v !== n && v >= 10 && v <= 999 && (n < 100 ? v < 100 : v >= 100)) out.add(v); };
    if (n >= 100) { add(d.h, d.o, d.t); add(d.t, d.h, d.o); add(d.o, d.t, d.h); add(d.h, (d.t + 1) % 10, d.o); add((d.h % 9) + 1, d.t, d.o); }
    else { add(0, d.o, d.t); add(0, (d.t % 9) + 1, d.o); add(0, d.t, (d.o + 1) % 10); }
    return [...out];
  }

  const GAMES = {
    register: {
      name: 'Cash Register', emoji: '💳', color: 'pink',
      skill: 'Build prices with $100s, $10s and $1s',
      make(level) {
        const it = item();
        if (level >= 2 && Math.random() < 0.25) {
          const n = rand(110, 249);
          return {
            kind: 'register', n, item: it, noHundreds: true,
            prompt: `Pay ${money(n)} for the ${it.name}, but <b>no $100 bills</b>! Use $10 bills and $1 coins.`,
            speak: `Pay ${n} dollars for the ${it.name} without using any hundred-dollar bills.`, voice: ['line/register-noh', `p/${n}`],
            explain: `${unit(Math.floor(n / 100), 'h')} = ${Math.floor(n / 100) * 10} tens, so ${money(n)} = ${unit(Math.floor(n / 10), 't')} and ${unit(n % 10, 'o')}.`,
          };
        }
        const n = price(level);
        const [prompt, vk] = variant([
          [`Pay <b>exactly</b> ${money(n)} for the ${it.name}.`, 'line/register'],
          [`The ${it.name} costs ${money(n)}. Count out <b>exactly</b> that much.`, 'line/register-2'],
          [`Help the shopper pay <b>exactly</b> ${money(n)} for the ${it.name}.`, 'line/register-3'],
        ]);
        return {
          kind: 'register', n, item: it, prompt, speak: plain(prompt), voice: [vk, `p/${n}`],
          explain: `${money(n)} = ${placesFor(n).map((p) => unit(digitsOf(n)[p], p)).join(', ')}.`,
        };
      },
    },

    detective: {
      name: 'Price Tag Detective', emoji: '🔍', color: 'purple',
      skill: 'What is each digit worth?',
      make(level) {
        const n = price(level), d = digitsOf(n), places = placesFor(n), r = Math.random();
        if (r < 0.35) {
          const p = pick(places.filter((q) => d[q] > 0)), dig = d[p], val = dig * PLACE[p].mult;
          const hl = `<span class="hl-${p} hl-inline">${dig}</span>`;
          const [prompt, vk] = variant([
            [`What is the ${hl} in ${money(n)} worth?`, `line/det-worth-${dig}`],
            [`How much is the highlighted ${hl} worth?`, `line/det-worth-${dig}-2`],
            [`The ${hl} is highlighted. What is its value?`, `line/det-worth-${dig}-3`],
          ]);
          return {
            kind: 'mc', visual: priceTag(n, p), prompt, speak: `In the price ${n} dollars, what is the highlighted ${dig} worth?`, voice: [vk],
            choices: shuffle([dig, dig * 10, dig * 100]).map((v) => ({ value: v, label: money(v) })),
            answer: val,
            hint: `Which place is the ${dig} in? Check the chart:${pvChart(n, p)}`,
            explain: `The ${dig} is in the <b>${PLACE[p].name}</b> place, so it's worth ${unit(dig, p)} = <b>${money(val)}</b>.`,
          };
        }
        if (r < 0.55) {
          const p = pick(places), ans = d[p];
          const set = new Set([ans, ...places.map((q) => d[q])]);
          while (set.size < 4) set.add(rand(0, 9));
          const [prompt, vk] = variant([
            [`Which digit is in the <b>${PLACE[p].name}</b> place?`, `line/det-place-${p}`],
            [`Find the digit in the <b>${PLACE[p].name}</b> place.`, `line/det-place-${p}-2`],
            [`Look at the <b>${PLACE[p].name}</b> place. Which digit is there?`, `line/det-place-${p}-3`],
          ]);
          return {
            kind: 'mc', visual: priceTag(n), prompt, speak: `In the price ${n} dollars, ${plain(prompt).toLowerCase()}`, voice: [vk],
            choices: shuffle([...set]).map((v) => ({ value: v, label: String(v) })),
            answer: ans, big: true,
            hint: `From left to right the places go ${places.map((q) => PLACE[q].name).join(', ')}.`,
            explain: `${pvChart(n, p)}The ${PLACE[p].name} digit is <b>${ans}</b>.`,
          };
        }
        if (r < 0.75) {
          const p = pick(places.filter((q) => d[q] > 0)), dig = d[p], val = dig * PLACE[p].mult;
          return {
            kind: 'mc', visual: priceTag(n), prompt: `What is the <b>value</b> of the digit in the <b>${PLACE[p].name}</b> place?`,
            speak: `What is the value of the digit in the ${PLACE[p].name} place?`, voice: [`line/det-value-${p}`],
            choices: shuffle([dig, dig * 10, dig * 100]).map((v) => ({ value: v, label: money(v) })), answer: val,
            hint: `First find the digit in the ${PLACE[p].name} place. Then think: how many ${PLACE[p].name} is that?`,
            explain: `The ${PLACE[p].name} digit is ${dig}. ${unit(dig, p)} = <b>${money(val)}</b>.`,
          };
        }
        return {
          kind: 'mc', visual: matHTML(d, places), prompt: 'Which price matches this money?',
          speak: 'Which price matches this money?', voice: ['line/det-match'],
          choices: numChoices(n, lookAlikes(n)), answer: n, tags: true,
          hint: 'Count the bills in each column. The hundreds come first, then the tens, then the ones.',
          explain: `${placesFor(n).map((p) => unit(d[p], p)).join(', ')} = <b>${money(n)}</b>.`,
        };
      },
    },

    tagmaker: {
      name: 'Tag Maker', emoji: '🏷️', color: 'teal',
      skill: 'Word form, expanded form & standard form',
      make(level) {
        let n;
        do { n = price(level); } while (expParts(n).length < 2);
        const d = digitsOf(n), three = n >= 100;
        const type = pick(['w2s', 's2e', 'e2s', 's2w', 'u2s', 's2u']);
        const exp = joinParts(expParts(n));
        const expFull = `${exp} = ${money(n)}`;
        const swaps = three
          ? [d.h * 100 + d.o * 10 + d.t, d.h * 1000 + d.t * 10 + d.o, d.o * 100 + d.t * 10 + d.h, n + pick([100, -10, 10])]
          : [d.o * 10 + d.t, d.t * 100 + d.o, n + pick([10, -10]), d.t + d.o];
        if (type === 'w2s') {
          const [prompt, vk] = variant([
            ['The shopper read the price out loud. Which tag matches?', 'line/tag-w2s'],
            ['Which price tag shows this price?', 'line/tag-w2s-2'],
            ['The cashier said this price. Find the tag that matches.', 'line/tag-w2s-3'],
          ]);
          return {
            kind: 'mc', visual: `<div class="word-tag">“${words(n)} dollars”</div>`, prompt,
            speak: `${plain(prompt)} ${words(n)} dollars.`, voice: [vk, `p/${n}`],
            choices: numChoices(n, swaps), answer: n, tags: true,
            hint: three ? `“${words(n).split(' hundred')[0]} hundred” goes in the hundreds place. Then look at the tens and ones.` : 'The first word tells you the tens. The last word tells you the ones.',
            explain: `“${words(n)}” = ${expFull}.`,
          };
        }
        if (type === 's2e') {
          const cands = three
            ? [joinParts([d.h, d.t, d.o]), joinParts([d.h * 100, d.t, d.o]), joinParts([d.h * 10, d.t * 10, d.o]), joinParts([d.h * 100, d.t * 100, d.o]), joinParts([d.h * 100, d.o * 10, d.t])]
            : [joinParts([d.t, d.o]), joinParts([d.t * 100, d.o]), joinParts([d.t * 10, d.o * 10]), joinParts([d.o * 10, d.t])];
          const [prompt, vk] = variant([
            [`Stretch it out! Which shows ${money(n)} in <b>expanded form</b>?`, 'line/tag-s2e'],
            [`Which is the <b>expanded form</b> of ${money(n)}?`, 'line/tag-s2e-2'],
            [`Break ${money(n)} into hundreds, tens and ones. Which <b>expanded form</b> is right?`, 'line/tag-s2e-3'],
          ]);
          return {
            kind: 'mc', visual: priceTag(n), prompt, speak: plain(prompt), voice: [vk, `p/${n}`],
            choices: strChoices(exp, cands), answer: exp,
            hint: `Find what each digit is worth:${pvChart(n)}`,
            explain: `${pvChart(n)}${expFull}`,
          };
        }
        if (type === 'e2s') {
          const cands = [parseInt(expParts(n).join(''), 10), parseInt(String(n).replace(/0/g, ''), 10),
            three ? d.h * 100 + d.o * 10 + d.t : d.o * 10 + d.t, three ? d.h * 1000 + d.t * 10 + d.o : d.t * 100 + d.o];
          const [prompt, vk] = variant([
            ['The cashier added up the money like this. What is the price?', 'line/tag-e2s'],
            ['Put the parts together. What price is this?', 'line/tag-e2s-2'],
            ['This is the price in expanded form. Which tag shows it?', 'line/tag-e2s-3'],
          ]);
          return {
            kind: 'mc', visual: `<div class="word-tag exp">${exp}</div>`, prompt, speak: `${plain(prompt)} ${expParts(n).join(' plus ')}.`, voice: [vk],
            choices: numChoices(n, cands), answer: n, tags: true,
            hint: 'Put each part in its place on the chart, then read the digits.',
            explain: `${pvChart(n)}${expFull}`,
          };
        }
        if (type === 's2w') {
          const set = new Set([n, ...swaps.filter((v) => v > 0 && v < 1000)]);
          while (set.size < 4) set.add(Math.max(10, Math.min(999, n + pick([-100, -10, 10, 100]) * rand(1, 2))));
          return {
            kind: 'mc', visual: priceTag(n), prompt: 'Which words say this price?', speak: 'Which words say this price?', voice: ['line/tag-s2w'],
            choices: shuffle([...set].slice(0, 4)).map((v) => ({ value: v, label: `<span class="word-choice">${words(v)}</span>` })), answer: n,
            hint: three ? 'Say the hundreds first, then the tens and ones.' : 'Say the tens first, then the ones.',
            explain: `${money(n)} is “${words(n)} dollars”.`,
          };
        }
        if (type === 'u2s') {
          const order = Math.random() < 0.4 ? shuffle(placesFor(n)) : placesFor(n);
          const cands = [parseInt(String(n).replace(/0/g, ''), 10), ...swaps];
          return {
            kind: 'mc', visual: `<div class="word-tag eq">${unitList(d.h, d.t, d.o, order)}</div>`,
            prompt: order.join() === placesFor(n).join() ? 'What price is this?' : 'Careful, the places are mixed up! What price is this?',
            speak: 'What price is this many hundreds, tens and ones?', voice: ['line/tag-u2s'],
            choices: numChoices(n, cands), answer: n, tags: true,
            hint: 'Put each number in its own place: hundreds, then tens, then ones. A place with 0 still needs a 0!',
            explain: `${unitList(d.h, d.t, d.o, placesFor(n))} = <b>${money(n)}</b>.`,
          };
        }
        const right = unitList(d.h, d.t, d.o, placesFor(n));
        const wrongs = three
          ? [unitList(d.o, d.t, d.h), unitList(d.h, d.o, d.t), unitList(d.t, d.h, d.o), unitList(d.h, d.t, (d.o + 1) % 10)]
          : [`${unit(d.o, 't')}, ${unit(d.t, 'o')}`, `${unit(d.t, 'h')}, ${unit(d.o, 't')}`, `${unit(d.t, 't')}, ${unit((d.o + 1) % 10, 'o')}`];
        return {
          kind: 'mc', visual: priceTag(n), prompt: 'How many hundreds, tens and ones make this price?',
          speak: 'How many hundreds, tens and ones make this price?', voice: ['line/tag-s2u'],
          choices: strChoices(right, wrongs), answer: right,
          hint: `Read the digits from left to right:${pvChart(n)}`,
          explain: `${money(n)} = ${right}.`,
        };
      },
    },

    bestdeal: {
      name: 'Best Deal', emoji: '⚖️', color: 'yellow',
      skill: 'Compare prices with &lt;, &gt; and =',
      make(level) {
        const a = price(level), r = Math.random();
        const card = (it, p) => `<span class="deal-emoji">${it.emoji}</span><span class="deal-name">${it.name}</span>${priceTag(p)}`;
        if (r < 0.35) {
          const b = closeTo(a, level), [itA, itB] = items(2);
          const wantLess = Math.random() < 0.5, ans = (wantLess ? a < b : a > b) ? 0 : 1;
          const [prompt, vk] = variant(wantLess
            ? [['Which one costs <b>less</b>?', 'line/deal-less'], ['Which one is <b>cheaper</b>?', 'line/deal-less-2'], ['Which price is <b>lower</b>?', 'line/deal-less-3']]
            : [['Which one costs <b>more</b>?', 'line/deal-more'], ['Which one is <b>more expensive</b>?', 'line/deal-more-2'], ['Which price is <b>higher</b>?', 'line/deal-more-3']]);
          return {
            kind: 'mc', layout: 'deal', prompt,
            speak: `${plain(prompt)} The ${itA.name} for ${a} dollars, or the ${itB.name} for ${b} dollars?`, voice: [vk],
            choices: [{ value: 0, label: card(itA, a) }, { value: 1, label: card(itB, b) }], answer: ans,
            hint: 'Start with the biggest place. Compare the hundreds first, then the tens, then the ones.',
            explain: compareExplain(a, b),
          };
        }
        if (r < 0.6) {
          const b = Math.random() < 0.12 ? a : closeTo(a, level);
          const ans = a < b ? '<' : a > b ? '>' : '=';
          const [prompt, vk] = variant([
            ['Pick the sign that makes it true.', 'line/deal-sign'],
            ['Which sign goes in the box?', 'line/deal-sign-2'],
            ['Compare the prices. Pick less than, greater than, or equal to.', 'line/deal-sign-3'],
          ]);
          return {
            kind: 'mc', visual: `<div class="compare-row">${priceTag(a)}<span class="compare-q">?</span>${priceTag(b)}</div>`,
            prompt, speak: `Is ${a} dollars less than, greater than, or equal to ${b} dollars?`, voice: [vk],
            choices: [
              { value: '<', label: '<span class="sym">&lt;</span><small>less than</small>' },
              { value: '=', label: '<span class="sym">=</span><small>equal to</small>' },
              { value: '>', label: '<span class="sym">&gt;</span><small>greater than</small>' },
            ],
            answer: ans,
            hint: 'The open side of the sign faces the bigger number, like a hungry alligator! 🐊 Compare hundreds, then tens, then ones.',
            explain: compareExplain(a, b),
          };
        }
        if (r < 0.8) {
          const set = new Set([a]);
          for (const c of shuffle(lookAlikes(a))) if (set.size < 3) set.add(c);
          while (set.size < 3) set.add(closeTo(a, level));
          const prices = [...set], its = items(3), most = Math.random() < 0.5;
          const target = most ? Math.max(...prices) : Math.min(...prices);
          return {
            kind: 'mc', layout: 'deal', prompt: `Which of these three costs the <b>${most ? 'most' : 'least'}</b>?`,
            speak: `Which of these three costs the ${most ? 'most' : 'least'}?`, voice: [most ? 'line/deal-most3' : 'line/deal-least3'],
            choices: prices.map((p, i) => ({ value: p, label: card(its[i], p) })), answer: target,
            hint: 'Compare the hundreds of all three first. If two are the same, compare their tens.',
            explain: `In order from least to greatest: ${[...prices].sort((x, y) => x - y).map(money).join(', ')}. So <b>${money(target)}</b> costs the ${most ? 'most' : 'least'}.`,
          };
        }
        const lo = level <= 1 ? 10 : 100, hi = level <= 1 ? 99 : 999, step = level <= 1 ? 10 : 100;
        const x = Math.max(lo + 2, Math.min(hi - 1, a));
        const bigger = x + rand(1, Math.min(step, hi - x));
        // The others are a bit less than x, or x itself (not greater!).
        const below = Array.from({ length: Math.min(step, x - lo) }, (_, i) => x - 1 - i);
        const opts = [bigger, ...shuffle([x, ...below]).slice(0, 2)];
        return {
          kind: 'mc', prompt: `Which price is <b>greater than</b> ${money(x)}?`, speak: `Which price is greater than ${x} dollars?`, voice: ['line/deal-over', `p/${x}`],
          choices: shuffle(opts.slice(0, 3)).map((v) => ({ value: v, label: money(v) })), answer: bigger, tags: true,
          hint: `Compare each price with ${money(x)}, starting with the biggest place.`,
          explain: compareExplain(bigger, x),
        };
      },
    },

    roundit: {
      name: 'Round-It Sale', emoji: '🎯', color: 'orange',
      skill: 'Round to the nearest 10 or 100',
      make(level) {
        const r = Math.random(), roundTo = (n, to) => Math.round(n / to) * to;
        if (r < 0.2) {
          const to = level <= 1 ? 10 : pick([10, 100]);
          const T = level <= 1 ? rand(2, 9) * 10 : to === 10 ? rand(11, 99) * 10 : rand(2, 9) * 100;
          const inRange = () => T - to / 2 + rand(0, to - 1);
          let good; do { good = inRange(); } while (good === T);
          const bad1 = T + to / 2 + rand(0, to / 2 - 1), bad2 = T - to / 2 - rand(1, to / 2);
          const place = to === 10 ? 'ten' : 'hundred';
          return {
            kind: 'mc', prompt: `Which price rounds to <b>${money(T)}</b> (nearest ${place})?`,
            speak: `Rounding to the nearest ${place}, which price rounds to ${T} dollars?`, voice: [`line/round-which-${to}`, `p/${T}`],
            choices: shuffle([good, bad1, bad2]).map((v) => ({ value: v, label: money(v) })), answer: good, tags: true,
            hint: `Prices that round to ${T} are between ${T - to / 2} and ${T + to / 2 - 1}.`,
            explain: `${good} rounds to ${roundTo(good, to)}. ${bad1} rounds to ${roundTo(bad1, to)}, and ${bad2} rounds to ${roundTo(bad2, to)}.`,
          };
        }
        if (r < 0.35 && level >= 2) {
          const to = level >= 3 ? pick([10, 100]) : 10, [i1, i2] = items(2);
          const a = to === 10 ? rand(11, 99) : rand(101, 499), b = to === 10 ? rand(11, 99) : rand(101, 499);
          const ans = roundTo(a, to) + roundTo(b, to);
          const cands = [a + b, roundTo(a + b, to) === ans ? ans + to : roundTo(a + b, to), ans - to, ans + to];
          const place = to === 10 ? 'ten' : 'hundred';
          return {
            kind: 'mc', visual: `<div class="compare-row"><span class="deal-emoji">${i1.emoji}</span>${priceTag(a)}<span class="sale-plus">+</span><span class="deal-emoji">${i2.emoji}</span>${priceTag(b)}</div>`,
            prompt: `About how much for both? Round each price to the nearest <b>${place}</b>, then add.`,
            speak: `About how much do both cost? Round each price to the nearest ${place}, then add.`, voice: [`line/round-estimate-${to}`],
            choices: numChoices(ans, cands, money, 3).sort((x, y) => x.value - y.value), answer: ans, tags: true,
            hint: `Round ${a} first, then round ${b}. Then add the two rounded prices.`,
            explain: `${a} rounds to ${roundTo(a, to)}, and ${b} rounds to ${roundTo(b, to)}. ${roundTo(a, to)} + ${roundTo(b, to)} = <b>${money(ans)}</b>.`,
          };
        }
        let n, to;
        if (level <= 1) { to = 10; do { n = rand(11, 99); } while (n % 10 === 0); }
        else if (level === 2) { to = pick([10, 100]); do { n = rand(101, 999); } while (n % to === 0); }
        else {
          to = pick([10, 100]);
          const rr = Math.random();
          if (to === 10) n = rr < 0.4 ? rand(10, 99) * 10 + 5 : rr < 0.6 ? rand(991, 999) : rand(101, 999);
          else n = rr < 0.4 ? rand(1, 9) * 100 + 50 + rand(0, 9) : rr < 0.6 ? rand(951, 999) : rand(101, 999);
          if (n % to === 0) n += 1;
        }
        const low = Math.floor(n / to) * to, high = low + to, mid = low + to / 2, ans = n >= mid ? high : low;
        const other = to === 10 && n >= 100 ? Math.round(n / 100) * 100 : (low - to > 0 ? low - to : high + to);
        const it = item(), place = to === 10 ? 'ten' : 'hundred';
        const [prompt, vk] = variant([
          [`The ${it.emoji} ${it.name} costs ${money(n)}. Round it to the nearest <b>${place}</b>.`, `line/round-${to}`],
          [`What is ${money(n)} rounded to the nearest <b>${place}</b>?`, `line/round-${to}-2`],
          [`Sale sign! Estimate the ${it.emoji} ${it.name}'s price, ${money(n)}, to the nearest <b>${place}</b>.`, `line/round-${to}-3`],
        ]);
        return {
          kind: 'mc', visual: numberLine(n, low, high), prompt,
          speak: `${plain(prompt)}`, voice: [vk, `p/${n}`],
          choices: numChoices(ans, [low, high, other], money, 3).sort((x, y) => x.value - y.value),
          answer: ans,
          hint: `Is ${n} closer to ${low} or ${high}? The middle is ${mid}.`,
          explain: n === mid ? `${n} is exactly in the middle, and middle numbers round <b>up</b> to ${money(high)}!`
            : `${n} is closer to ${ans}, so it rounds to <b>${money(ans)}</b>.`,
        };
      },
    },

    regroup: {
      name: 'Change Machine', emoji: '🏦', color: 'blue',
      skill: 'Trade and regroup (10 ones = 1 ten)',
      make(level) {
        const r = Math.random();
        if (r < 0.2) {
          const facts = [
            ['Trade one $100 bill for $10 bills. How many $10 bills do you get?', 10, 'One hundred is the same as 10 tens.', 'fact-100-10'],
            ['Trade one $10 bill for $1 coins. How many coins do you get?', 10, 'One ten is the same as 10 ones.', 'fact-10-1'],
            ['How many $10 bills are the same as one $100 bill?', 10, '10 tens make 1 hundred.', 'fact-10s-in-100'],
          ];
          if (level >= 2) {
            const k = rand(2, 9);
            facts.push([`How many $10 bills make ${money(k * 100)}?`, k * 10, `Each $100 is 10 tens, so ${k} hundreds = ${k * 10} tens.`, `fact-tens-${k}`]);
            facts.push(['How many $1 coins make $100?', 100, '10 tens = 100 ones.', 'fact-ones-100']);
            facts.push(['Trade one $100 bill for $1 coins. How many coins do you get?', 100, '1 hundred = 10 tens = 100 ones.', 'fact-100-1']);
          }
          if (level >= 3) {
            facts.push(['How many $10 bills make $1,000?', 100, '1,000 is 10 hundreds, and each hundred is 10 tens, so that is 100 tens!', 'fact-1000']);
            facts.push(['How many $100 bills make $1,000?', 10, '10 hundreds make 1 thousand.', 'fact-1000-100']);
          }
          const [q, ans, why, vkey] = pick(facts);
          return {
            kind: 'mc', visual: '<div class="machine">🏦 ⇄ 💵</div>', prompt: q, speak: q.replace(/\$/g, ''), voice: [`line/${vkey}`],
            choices: numChoices(ans, [ans / 10, ans * 10, ans + 1, ans - 1], String, 4), answer: ans, big: true,
            hint: 'Think about 10 of the smaller one making 1 of the bigger one.', explain: why,
          };
        }
        if (r < 0.45) {
          let c;
          if (level <= 1) c = { h: 0, t: rand(1, 7), o: rand(10, 18) };
          else if (level === 2) c = { h: rand(1, 7), t: rand(10, 16), o: rand(0, 9) };
          else c = { h: rand(1, 6), t: rand(10, 15), o: rand(10, 15) };
          const total = c.h * 100 + c.t * 10 + c.o, places = c.h ? ['h', 't', 'o'] : ['t', 'o'];
          const cands = [parseInt(places.map((p) => c[p]).join(''), 10), c.h + c.t + c.o,
            c.h * 100 + (c.t % 10) * 10 + (c.o % 10), total + pick([10, -10, 100])];
          const [prompt, vk] = variant([
            ['Look at all this money in the piggy bank! How much is it?', 'line/regroup-count'],
            ['Count all the money. How much is there?', 'line/regroup-count-2'],
            ['How much money is on the mat altogether?', 'line/regroup-count-3'],
          ]);
          return {
            kind: 'mc', visual: matHTML(c, places), prompt, speak: plain(prompt), voice: [vk],
            choices: numChoices(total, cands), answer: total, tags: true,
            hint: 'Watch out! There are more than 9 in a column. Trade 10 of them for 1 of the next bigger place.',
            explain: `${places.map((p) => unit(c[p], p)).join(' + ')} = ${places.map((p) => c[p] * PLACE[p].mult).join(' + ')} = <b>${money(total)}</b>.`,
          };
        }
        if (r < 0.7) {
          // Which shows the same amount after a trade?
          let h, t, o, right, wrongs;
          if (level <= 1) {
            t = rand(2, 9); o = rand(0, 9); h = 0;
            right = `${unit(t - 1, 't')}, ${unit(o + 10, 'o')}`;
            wrongs = [`${unit(t - 1, 't')}, ${unit(o + 1, 'o')}`, `${unit(t, 't')}, ${unit(o + 10, 'o')}`, `${unit(t + 1, 't')}, ${unit(o, 'o')}`];
          } else {
            h = rand(2, 9); t = rand(0, 8); o = rand(0, 9);
            if (Math.random() < 0.6 || t === 0) {
              right = unitList(h - 1, t + 10, o);
              wrongs = [unitList(h - 1, t + 1, o), unitList(h - 1, t, o + 10), unitList(h, t + 10, o)];
            } else {
              right = unitList(h, t - 1, o + 10);
              wrongs = [unitList(h, t - 1, o + 1), unitList(h - 1, t - 1, o + 10), unitList(h, t, o + 10)];
            }
          }
          const n = h * 100 + t * 10 + o;
          return {
            kind: 'mc', visual: `${priceTag(n)}<div class="word-tag eq">${h ? unitList(h, t, o) : `${unit(t, 't')}, ${unit(o, 'o')}`}</div>`,
            prompt: 'Which one shows the <b>same amount</b> of money?', speak: 'Which one shows the same amount of money?', voice: ['line/regroup-same'],
            choices: strChoices(right, wrongs), answer: right,
            hint: 'When you trade 1 of a bigger bill, you get 10 of the next smaller one. The total stays the same.',
            explain: `${right} is still ${money(n)}: one bill was traded for 10 smaller ones.`,
          };
        }
        let n, big, small, q, ans, cands, line;
        if (level <= 1) {
          do { n = rand(21, 99); } while (n % 10 === 0 && Math.random() < 0.7);
          const d = digitsOf(n); big = 't'; small = 'o'; ans = d.o + 10;
          line = `${unit(d.t - 1, 't')} and <span class="blank">?</span> ones`;
          q = `${n} dollars is the same as ${d.t - 1} tens and how many ones?`;
          cands = [d.o, d.o + 1, d.o + 20, n - 10 * (d.t - 1) + 1];
        } else {
          do { n = price(level); } while (n < 200);
          const d = digitsOf(n);
          if (d.t > 0 && Math.random() < 0.4) {
            big = 't'; small = 'o'; ans = d.o + 10;
            line = `${unit(d.h, 'h')}, ${unit(d.t - 1, 't')} and <span class="blank">?</span> ones`;
            q = `${n} dollars is the same as ${d.h} hundreds, ${d.t - 1} tens, and how many ones?`;
            cands = [d.o, d.o + 1, d.o + 100, d.o + 20];
          } else {
            big = 'h'; small = 't'; ans = d.t + 10;
            line = `${unit(d.h - 1, 'h')}, <span class="blank">?</span> tens and ${unit(d.o, 'o')}`;
            q = `${n} dollars is the same as ${d.h - 1} hundreds, how many tens, and ${d.o} ones?`;
            cands = [d.t, d.t + 1, d.t + 100, d.t + 20];
          }
        }
        const [prompt, vk] = variant([
          ['Break one bill into smaller ones. What goes in the box?', 'line/regroup-break'],
          ['Trade a bill for smaller bills. What number goes in the box?', 'line/regroup-break-2'],
          ['Fill in the box so it is the same amount of money.', 'line/regroup-break-3'],
        ]);
        return {
          kind: 'mc', visual: `${priceTag(n)}<div class="word-tag eq">= ${line}</div>`,
          prompt, speak: q, voice: [vk], choices: numChoices(ans, cands, String), answer: ans, big: true,
          hint: `One ${PLACE[big].one} was traded for 10 ${PLACE[small].name}. Add 10 to the ${PLACE[small].name} digit.`,
          explain: `Trade 1 ${PLACE[big].one} for 10 ${PLACE[small].name}: ${ans - 10} + 10 = <b>${ans}</b> ${PLACE[small].name}.`,
        };
      },
    },
  };
  GAMES.spelling = {
    name: 'Letter Bead Bar', emoji: '📿', color: 'pink', featured: true,
    skill: 'Spell your weekly spelling words',
    maxLevel: 2,
    levels: { 1: { label: 'Peek, then spell', short: 'Peek first' }, 2: { label: 'Listen only (like the test)', short: 'Test style' } },
    make(level) { return spellQuestion(pickSpellWord(), level <= 1 || !canSpeak); },
    home: () => renderSpellHome(),
  };
  GAMES.receipt = {
    name: 'Receipt Counter', emoji: '🧾', color: 'pink',
    skill: 'Add up to 1000 with regrouping',
    maxLevel: 4,
    levels: {
      1: { label: 'Learn: add step by step', short: 'Learn it' },
      2: { label: 'On your own: regroup ones or tens', short: 'On your own' },
      3: { label: 'Regroup ones and tens + stories', short: 'Harder' },
      4: { label: 'Thinking Cap: missing digits', short: 'Challenge' },
    },
    make: (level) => receiptQuestion(level),
  };
  GAMES.patterns = {
    name: 'Display Window', emoji: '🎀', color: 'purple',
    skill: 'Add & subtract patterns and code',
    maxLevel: 3, chip: 'Chapter 3',
    levels: {
      1: { label: 'Learn: find the pattern step by step', short: 'Learn it' },
      2: { label: 'On your own: number patterns & stories', short: 'On your own' },
      3: { label: 'On your own: shapes and code', short: 'Shapes & code' },
    },
    make: (level) => patternQuestion(level),
  };
  GAMES.subtract = {
    name: 'Gift Card Desk', emoji: '🎁', color: 'teal',
    skill: 'Subtract up to 1000 with regrouping',
    maxLevel: 4, chip: 'Chapter 3',
    levels: {
      1: { label: 'Learn: subtract step by step', short: 'Learn it' },
      2: { label: 'On your own: regroup once', short: 'On your own' },
      3: { label: 'Regroup twice, stories & checking', short: 'Harder' },
      4: { label: 'Zeros, missing digits & checking', short: 'Challenge' },
    },
    make: (level) => subtractQuestion(level),
  };
  GAMES.compare = {
    name: 'Bar Model Boutique', emoji: '📊', color: 'blue',
    skill: 'Compare two sets with bar models',
    maxLevel: 3, chip: 'Chapter 4',
    levels: {
      1: { label: 'Learn: bar models step by step', short: 'Learn it' },
      2: { label: 'Choose + or −, match the bar model', short: 'On your own' },
      3: { label: 'Like the test: solve and check', short: 'Test style' },
    },
    make: (level) => compareQuestion(level),
  };
  GAMES.muldiv = {
    name: 'Party Pack Shop', emoji: '🎉', color: 'orange',
    skill: 'Multiply & divide with equal groups',
    focusText: 'Chapter 5 test practice: multiply & divide',
    maxLevel: 3, chip: 'Test: Chapter 5',
    levels: {
      1: { label: 'Learn: multiply & divide step by step', short: 'Learn it' },
      2: { label: 'On your own: pictures, arrays & missing numbers', short: 'On your own' },
      3: { label: 'Like the test: stories & mixed questions', short: 'Test style' },
    },
    make: (level) => muldivQuestion(level),
  };
  GAMES.sell = {
    name: 'Open for Business', emoji: '🛎️', color: 'yellow', hidden: true,
    skill: 'Sell to customers and make change (subtraction)',
    levels: {
      1: { label: 'Change from $20 and $50', short: '$20 & $50' },
      2: { label: 'Change from $100s', short: '$100s' },
      3: { label: 'Two items and big bills', short: 'Big bills' },
    },
    make: (level) => changeQuestion(level),
    home: () => renderRoom(), homeLabel: 'Back to My Boutique',
  };
  // Stores she has finished with. Their code stays, so they can come back: remove the id here.
  for (const id of ['register', 'tagmaker']) GAMES[id].archived = true;
  // Test practice gets a big card at the top of the mall (null for none).
  const FOCUS = 'muldiv';
  // What she's learning now comes first in the mall.
  const CURRENT = ['compare', 'patterns', 'subtract', 'receipt'];
  const GAME_IDS = [...CURRENT, ...Object.keys(GAMES).filter((id) => !CURRENT.includes(id) && id !== FOCUS && !GAMES[id].featured && !GAMES[id].hidden && !GAMES[id].archived)];
  const ALL_IDS = ['spelling', ...(FOCUS ? [FOCUS] : []), ...GAME_IDS, 'sell'];
  const maxLevel = (id) => GAMES[id].maxLevel || 3;
  const levelInfo = (id, lv) => (GAMES[id].levels || LEVELS)[lv];

  // ---------- Rewards ----------
  const DECOR = [
    { id: 'flowers', e: '💐', name: 'Flowers', cost: 10 }, { id: 'balloons', e: '🎈', name: 'Balloons', cost: 12 },
    { id: 'plant', e: '🪴', name: 'Plant', cost: 15 }, { id: 'gifts', e: '🎁', name: 'Gift boxes', cost: 18 },
    { id: 'mirror', e: '🪞', name: 'Mirror', cost: 20 }, { id: 'lights', e: '🌟', name: 'Star lights', cost: 22 },
    { id: 'couch', e: '🛋️', name: 'Comfy couch', cost: 25 }, { id: 'teddy', e: '🧸', name: 'Big teddy', cost: 28 },
    { id: 'cake', e: '🎂', name: 'Cake stand', cost: 30 }, { id: 'bunny', e: '🐇', name: 'Shop bunny', cost: 35 },
    { id: 'cat', e: '🐈', name: 'Shop cat', cost: 40 }, { id: 'dog', e: '🐕', name: 'Shop puppy', cost: 40 },
    { id: 'rainbow', e: '🌈', name: 'Rainbow', cost: 50 }, { id: 'disco', e: '🪩', name: 'Disco ball', cost: 60 },
    { id: 'gem', e: '💎', name: 'Giant gem', cost: 80 }, { id: 'crown', e: '👑', name: 'Golden crown', cost: 100 },
    { id: 'unicorn', e: '🦄', name: 'Real unicorn', cost: 120 }, { id: 'castle', e: '🏰', name: 'Castle', cost: 150 },
  ];

  // ---------- Merchandise: buy it, stock a shelf, sell it ----------
  const MERCH_CATS = [
    { id: 'fashion', name: 'Fashion', e: '👗' }, { id: 'accessories', name: 'Accessories', e: '👜' },
    { id: 'toys', name: 'Toys', e: '🧸' }, { id: 'treats', name: 'Treats', e: '🧁' },
    { id: 'beauty', name: 'Beauty', e: '💅' }, { id: 'art', name: 'Art & Music', e: '🎨' },
    { id: 'sports', name: 'Sports', e: '🛼' }, { id: 'pets', name: 'Pets', e: '🐹' },
  ];
  const MERCH = [
    ['fashion', '👗', 'Party dress', 20], ['fashion', '👚', 'Flowy blouse', 12], ['fashion', '👕', 'Graphic tee', 10],
    ['fashion', '👖', 'Jeans', 14], ['fashion', '🩳', 'Shorts', 10], ['fashion', '🧥', 'Puffy coat', 22],
    ['fashion', '🩱', 'Swimsuit', 12], ['fashion', '👘', 'Kimono', 24], ['fashion', '🧦', 'Fuzzy socks', 6],
    ['fashion', '🧣', 'Cozy scarf', 8], ['fashion', '🧤', 'Mittens', 8], ['fashion', '🥋', 'Karate uniform', 18],
    ['accessories', '👜', 'Handbag', 18], ['accessories', '👛', 'Coin purse', 9], ['accessories', '🎒', 'Backpack', 15],
    ['accessories', '🕶️', 'Sunglasses', 11], ['accessories', '👒', 'Sun hat', 12], ['accessories', '🎀', 'Hair bow', 5],
    ['accessories', '👑', 'Tiara', 30], ['accessories', '💍', 'Sparkly ring', 28], ['accessories', '📿', 'Bead bracelet', 7],
    ['accessories', '⌚', 'Watch', 25], ['accessories', '👟', 'Sneakers', 16], ['accessories', '🩰', 'Ballet shoes', 14],
    ['accessories', '👢', 'Boots', 18], ['accessories', '👠', 'Fancy shoes', 20], ['accessories', '🌂', 'Umbrella', 9],
    ['toys', '🧸', 'Teddy bear', 12], ['toys', '🦄', 'Unicorn plush', 16], ['toys', '🪀', 'Yo-yo', 5],
    ['toys', '🪁', 'Kite', 9], ['toys', '🎲', 'Board game', 11], ['toys', '🧩', 'Puzzle', 9],
    ['toys', '🪅', 'Piñata', 14], ['toys', '🎮', 'Video game', 35], ['toys', '🤖', 'Robot', 22],
    ['toys', '🪆', 'Nesting dolls', 13], ['toys', '🎈', 'Balloon', 4], ['toys', '🔮', 'Magic ball', 15],
    ['treats', '🧁', 'Cupcake', 4], ['treats', '🍩', 'Donut', 3], ['treats', '🍪', 'Cookie', 3],
    ['treats', '🍭', 'Lollipop', 2], ['treats', '🍫', 'Chocolate bar', 4], ['treats', '🍦', 'Ice cream', 5],
    ['treats', '🍓', 'Strawberries', 6], ['treats', '🎂', 'Birthday cake', 18], ['treats', '🥤', 'Smoothie', 6],
    ['treats', '🍿', 'Popcorn', 4], ['treats', '🧋', 'Bubble tea', 7], ['treats', '🍬', 'Candy', 2],
    ['beauty', '💅', 'Nail polish', 6], ['beauty', '💄', 'Lip gloss', 7], ['beauty', '🧴', 'Lotion', 8],
    ['beauty', '🪞', 'Hand mirror', 10], ['beauty', '🌸', 'Flower spray', 9], ['beauty', '🧼', 'Fancy soap', 4],
    ['beauty', '🫧', 'Bubble bath', 8], ['beauty', '🪥', 'Sparkle toothbrush', 3], ['beauty', '💎', 'Gem stickers', 5],
    ['art', '🎨', 'Paint set', 12], ['art', '🖍️', 'Crayons', 5], ['art', '✏️', 'Pencil', 2],
    ['art', '📓', 'Notebook', 4], ['art', '📚', 'Book set', 15], ['art', '✂️', 'Scissors', 5],
    ['art', '🖊️', 'Gel pen', 3], ['art', '🎹', 'Keyboard', 40], ['art', '🎸', 'Guitar', 45],
    ['art', '📷', 'Camera', 38], ['art', '🎧', 'Headphones', 30], ['art', '🎤', 'Microphone', 20],
    ['sports', '🛼', 'Roller skates', 24], ['sports', '⚽', 'Soccer ball', 10], ['sports', '🏀', 'Basketball', 10],
    ['sports', '🏐', 'Volleyball', 10], ['sports', '🏸', 'Badminton set', 12], ['sports', '🛹', 'Skateboard', 26],
    ['sports', '⛸️', 'Ice skates', 24], ['sports', '🚲', 'Bike', 60], ['sports', '🥏', 'Flying disc', 6],
    ['sports', '🎳', 'Bowling set', 16], ['sports', '🤸', 'Gym mat', 14], ['sports', '🏊', 'Swim goggles', 7],
    ['pets', '🐹', 'Hamster', 20], ['pets', '🐰', 'Bunny', 25], ['pets', '🐠', 'Goldfish', 8],
    ['pets', '🐢', 'Turtle', 22], ['pets', '🦜', 'Parrot', 40], ['pets', '🐱', 'Kitten plush', 14],
    ['pets', '🦴', 'Dog bone', 3], ['pets', '🐾', 'Paw-print leash', 6], ['pets', '🐶', 'Puppy plush', 14],
  ].map(([cat, e, name, cost]) => ({ cat, e, name, cost, id: name.toLowerCase().replace(/[^a-z]+/g, '-') }));
  const MERCH_BY_ID = Object.fromEntries(MERCH.map((m) => [m.id, m]));
  // Selling earns back the cost plus about 50% profit.
  const sellValue = (m) => m.cost + Math.ceil(m.cost / 2) + 1;

  const SLOTS_PER_SHELF = 4, MAX_SHELVES = 5;
  function shelves() {
    const n = S.shelfCount * SLOTS_PER_SHELF;
    while (S.shelves.length < n) S.shelves.push(null);
    return S.shelves;
  }
  const onShelf = (id) => shelves().filter((x) => x === id).length;
  const inStockroom = (id) => (S.inv[id] || 0) - onShelf(id);
  const stockedSlots = () => shelves().map((id, i) => [id, i]).filter(([id]) => id && MERCH_BY_ID[id]);
  const shelfCost = () => 40 + (S.shelfCount - 2) * 20;

  const WALLS = [
    { id: 'pink', name: 'Bubblegum', cost: 0 }, { id: 'mint', name: 'Mint', cost: 30 },
    { id: 'lavender', name: 'Lavender', cost: 30 }, { id: 'ocean', name: 'Ocean', cost: 40 },
    { id: 'sunset', name: 'Sunset', cost: 45 }, { id: 'galaxy', name: 'Galaxy', cost: 75 },
  ];

  // ---------- Saved progress ----------
  const KEY = 'pvb-v1';
  const DEFAULT = { started: false, name: '', coins: 0, levels: {}, streaks: {}, stats: {}, owned: [], walls: ['pink'], wall: 'pink', sound: true, autoRead: false, spell: {}, spellList: null, inv: {}, shelves: [], shelfCount: 2 };
  const fresh = () => JSON.parse(JSON.stringify(DEFAULT));
  let S = load();
  // One-time changes a grown-up asked for. Each runs once on each device.
  const ONE_TIME = {
    'patterns-subtraction': () => { S.levels.patterns = 1; S.streaks.patterns = 0; }, // Display Window back to Learn for Lesson 6
  };
  S.done = S.done || [];
  if (Object.keys(ONE_TIME).some((id) => !S.done.includes(id))) {
    for (const [id, fn] of Object.entries(ONE_TIME)) if (!S.done.includes(id)) { if (S.started) fn(); S.done.push(id); }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return Object.assign(fresh(), JSON.parse(raw));
    } catch (e) { /* storage unavailable */ }
    return fresh();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
    updateTopbar();
  }
  const levelOf = (id) => S.levels[id] || 1;

  function recordResult(id, firstTry) {
    const st = S.stats[id] || (S.stats[id] = { right: 0, total: 0 });
    st.total++;
    if (firstTry) st.right++;
    let s = S.streaks[id] || 0, change = 0;
    const lv = levelOf(id);
    if (firstTry) {
      s = s >= 0 ? s + 1 : 1;
      if (s >= 5 && lv < maxLevel(id)) { S.levels[id] = lv + 1; s = 0; change = 1; }
    } else {
      s = s <= 0 ? s - 1 : -1;
      if (s <= -3 && lv > 1) { S.levels[id] = lv - 1; s = 0; change = -1; }
    }
    S.streaks[id] = s;
    save();
    return change;
  }

  // ---------- Sound & speech ----------
  let AC;
  function audio() {
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, start, dur, type = 'sine', vol = 0.15) {
    if (!S.sound) return;
    const a = audio();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + start;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    tap: () => tone(700, 0, 0.07, 'triangle', 0.08),
    good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.14)),
    bad: () => { tone(260, 0, 0.18, 'sine', 0.12); tone(210, 0.14, 0.25, 'sine', 0.1); },
    coin: () => { tone(988, 0, 0.08, 'square', 0.05); tone(1319, 0.08, 0.3, 'square', 0.05); },
    fanfare: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.13)),
  };
  const canSpeak = 'speechSynthesis' in window;
  function speak(text) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.9; u.pitch = 1.1;
    speechSynthesis.speak(u);
  }

  function speakSeq(parts) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    for (const [text, rate, lang] of parts) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'en-US'; u.rate = rate || 0.9; u.pitch = 1.1;
      speechSynthesis.speak(u);
    }
  }

  // ---------- Recorded voice ----------
  // Clips recorded with ElevenLabs (see tools/voice/). A line and a price are
  // joined with the silence trimmed; anything not recorded (or offline and not
  // saved yet) falls back to the device's built-in voice.
  let VOICE = null;
  fetch('audio/manifest.json').then((r) => (r.ok ? r.json() : null)).then((m) => { VOICE = m && m.clips; }).catch(() => {});
  const clipCache = new Map();
  let voiceSources = [], voiceToken = 0;
  function loadClip(key, ctx) {
    if (!clipCache.has(key)) {
      const p = fetch(VOICE[key][0]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)));
      p.catch(() => clipCache.delete(key));
      clipCache.set(key, p);
    }
    return clipCache.get(key);
  }
  function stopVoice() {
    voiceToken++;
    for (const s of voiceSources) { try { s.stop(); } catch (e) { /* already stopped */ } }
    voiceSources = [];
    if (canSpeak) speechSynthesis.cancel();
  }
  async function say(keys, fallback) {
    stopVoice();
    const token = voiceToken, ctx = audio();
    if (VOICE && ctx && keys && keys.length && keys.every((k) => VOICE[k])) {
      try {
        const bufs = await Promise.all(keys.map((k) => loadClip(k, ctx)));
        if (token !== voiceToken) return;
        let t = ctx.currentTime + 0.03;
        keys.forEach((k, i) => {
          const [, start, end] = VOICE[k], src = ctx.createBufferSource();
          src.buffer = bufs[i]; src.connect(ctx.destination);
          src.start(t, start, end - start);
          voiceSources.push(src);
          t += end - start + 0.06;
        });
        return;
      } catch (e) { /* fall back to the device voice */ }
    }
    if (token === voiceToken && fallback) speakSeq(fallback);
  }

  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#ff5fa2', '#8b5cf6', '#14b8a6', '#fbbf24', '#fb923c', '#60a5fa'];
    for (let i = 0; i < 60; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = pick(colors);
      p.style.animationDelay = Math.random() * 0.3 + 's';
      p.style.animationDuration = 1.3 + Math.random() + 's';
      p.style.setProperty('--r', rand(0, 360) + 'deg');
      p.style.setProperty('--x', rand(-80, 80) + 'px');
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2800);
  }

  let toastTimer;
  function toast(html) {
    const t = $('#toast');
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------- Screens ----------
  const screen = $('#screen');
  const avatar = (cls = '') => `<img class="avatar ${cls}" src="img/hannah-head.jpg" alt="">`;
  const mallName = () => (S.name ? `${S.name}'s Mall` : 'Place Value Boutique');

  function updateTopbar() {
    $('#coinCount').textContent = S.coins;
    $('#soundBtn').textContent = S.sound ? '🔔' : '🔕';
  }
  function setScreen(html, { title = mallName(), home = true } = {}) {
    stopVoice();
    $('#title').textContent = title;
    $('#homeBtn').style.visibility = home ? 'visible' : 'hidden';
    screen.innerHTML = html;
    screen.scrollTop = 0;
    window.scrollTo(0, 0);
    updateTopbar();
  }

  function renderWelcome() {
    setScreen(`
      <section class="welcome">
        ${avatar('xl')}
        <h2>Welcome, shopper!</h2>
        <p>Every store in this mall is a place value puzzle. Solve them to earn <b>🪙 Sparkle Coins</b> and decorate your very own boutique.</p>
        <label class="field">What's your name?
          <input id="nameInput" maxlength="16" autocomplete="off" autocapitalize="words" placeholder="Type your name">
        </label>
        <button class="btn primary big" id="startBtn">Let's go shopping! ➜</button>
      </section>`, { title: 'Place Value Boutique', home: false });
    const go = () => { S.started = true; S.name = $('#nameInput').value.trim().slice(0, 16); save(); sfx.fanfare(); renderMall(); };
    $('#startBtn').onclick = go;
    $('#nameInput').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  function stars(n, max = 3) { return '★'.repeat(n) + '☆'.repeat(max - n); }

  function renderMall() {
    const cards = GAME_IDS.map((id) => {
      const g = GAMES[id], lv = levelOf(id);
      return `<button class="store c-${g.color}" data-game="${id}">
        <span class="store-awning"></span>
        <span class="store-emoji">${g.emoji}</span>
        <span class="store-name">${g.name}</span>
        <span class="store-skill">${g.skill}</span>
        <span class="store-level" aria-label="Level ${lv}">${stars(lv, maxLevel(id))} <small>${levelInfo(id, lv).short}</small></span>
        ${CURRENT.includes(id) ? `<span class="new-chip">${g.chip || 'Chapter 2'}</span>` : ''}
      </button>`;
    }).join('');
    const sp = GAMES.spelling, spLv = levelOf('spelling');
    const featured = `<button class="store featured c-${sp.color}" data-game="spelling">
        <span class="store-awning"></span>
        <span class="store-emoji">${sp.emoji}</span>
        <span class="featured-text">
          <span class="store-name">${sp.name}</span>
          <span class="store-skill">${sp.skill}: ${spellWords().length} words</span>
          <span class="store-level" aria-label="Level ${spLv}">${stars(spLv, 2)} <small>${sp.levels[spLv].short}</small></span>
        </span>
      </button>`;
    const fg = FOCUS && GAMES[FOCUS], fLv = FOCUS && levelOf(FOCUS);
    const focus = fg ? `<button class="store featured focus c-${fg.color}" data-game="${FOCUS}">
        <span class="store-awning"></span>
        <span class="store-emoji">${fg.emoji}</span>
        <span class="featured-text">
          <span class="store-name">${fg.name}</span>
          <span class="store-skill">${fg.focusText}</span>
          <span class="store-level" aria-label="Level ${fLv}">${stars(fLv, maxLevel(FOCUS))} <small>${levelInfo(FOCUS, fLv).short}</small></span>
        </span>
        <span class="new-chip">${fg.chip}</span>
      </button>` : '';
    setScreen(`
      <section class="mall">
        <div class="guide">${avatar('lg')}<p class="bubble">Hi${S.name ? ' ' + escapeHTML(S.name) : ''}! Pick a store to play. 👋</p></div>
        ${focus}
        ${featured}
        <div class="store-grid">${cards}</div>
        <div class="mall-extras">
          <button class="extra c-pink" id="shopBtn"><span>🛍️</span>Sparkle Shop<small>Spend your coins</small></button>
          <button class="extra c-purple" id="roomBtn"><span>🏠</span>My Boutique<small>Stock shelves & sell</small></button>
        </div>
        <button class="grownups" id="parentBtn">🔒 Grown-ups</button>
      </section>`, { home: false });
    screen.querySelectorAll('.store').forEach((b) => {
      b.onclick = () => { sfx.tap(); const g = GAMES[b.dataset.game]; if (g.home) g.home(); else startRound(b.dataset.game); };
    });
    $('#shopBtn').onclick = () => { sfx.tap(); renderShop(); };
    $('#roomBtn').onclick = () => { sfx.tap(); renderRoom(); };
    $('#parentBtn').onclick = renderParentGate;
  }

  function escapeHTML(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Round ----------
  const ROUND_LEN = 5;
  let R = null;

  function startRound(id) {
    const len = id === 'sell' ? Math.min(ROUND_LEN, stockedSlots().length) : ROUND_LEN;
    R = { id, index: 0, firstTries: 0, coins: 0, len, used: [] };
    nextQuestion();
  }

  // Spelling practice test: every word once, one try each, no hints.
  function startSpellTest() {
    const order = shuffle(spellWords());
    R = { id: 'spelling', test: true, order, results: [], index: 0, firstTries: 0, coins: 0, len: order.length, used: [] };
    nextQuestion();
  }

  function nextQuestion() {
    if (R.index >= R.len || (R.id === 'sell' && !stockedSlots().length)) return R.test ? (R.testEnd || renderTestEnd)() : renderRoundEnd();
    R.q = R.test ? (R.testQ ? R.testQ(R.index) : spellQuestion(R.order[R.index], false)) : GAMES[R.id].make(levelOf(R.id));
    if (R.q.w) R.used.push(R.q.w.word);
    R.attempts = 0;
    R.locked = false;
    renderQuestion();
  }

  function dotsHTML() {
    return Array.from({ length: R.len }, (_, i) =>
      `<span class="dot ${i < R.index ? 'done' : i === R.index ? 'now' : ''}"></span>`).join('');
  }

  function renderQuestion() {
    const g = GAMES[R.id], q = R.q, lv = levelOf(R.id);
    const head = `
      <div class="game-head c-${g.color}">
        <span class="game-emoji">${g.emoji}</span>
        <div class="dots ${R.len > 8 ? 'many' : ''}" aria-label="Question ${R.index + 1} of ${R.len}">${dotsHTML()}</div>
        <span class="level-chip">${R.test ? 'Test' : stars(lv, maxLevel(R.id))}</span>
      </div>`;
    const sayBtn = canSpeak ? '<button class="say" id="sayBtn" aria-label="Read it to me">🔊</button>' : '';
    let body;
    if (q.kind === 'register') {
      const places = q.noHundreds ? ['t', 'o'] : q.n >= 100 || lv >= 2 ? ['h', 't', 'o'] : ['t', 'o'];
      R.counts = { h: 0, t: 0, o: 0 };
      R.places = places;
      body = `
        <div class="play split">
          <div class="q-card">
            <div class="register-item"><span class="big-emoji">${q.item.emoji}</span>${priceTag(q.n)}</div>
            <p class="prompt">${q.prompt} ${sayBtn}</p>
            <p class="subtle">Tap the money to put it on the counter. Tap money on the counter to take it back.</p>
          </div>
          <div class="register-side">
            <div id="matWrap">${matHTML(R.counts, places, true)}</div>
            <div class="tray">${places.map((p) => `<button class="tray-btn" data-p="${p}" aria-label="Add a ${PLACE[p].bill}">${billHTML(p)}</button>`).join('')}</div>
            <div class="actions">
              <button class="btn ghost" id="clearBtn">↺ Start over</button>
              <button class="btn primary" id="payBtn">Pay ✔</button>
            </div>
          </div>
        </div>`;
    } else if (q.kind === 'spell') {
      body = spellBody(q);
    } else if (q.kind === 'change') {
      body = changeBody(q);
    } else if (q.kind === 'steps') {
      body = stepsBody(q);
    } else {
      const cls = q.layout === 'deal' ? `choices deal n${q.choices.length}` : q.layout ? `choices ${q.layout} n${q.choices.length}` : `choices ${q.big ? 'big' : ''} ${q.tags ? 'tags' : ''} n${q.choices.length}`;
      body = `
        <div class="play">
          <div class="q-card">
            ${q.visual ? `<div class="visual">${q.visual}</div>` : ''}
            <p class="prompt">${q.prompt} ${sayBtn}</p>
          </div>
          <div class="${cls}">
            ${q.choices.map((c, i) => `<button class="choice" data-i="${i}">${c.label}</button>`).join('')}
          </div>
        </div>`;
    }
    setScreen(`${head}${body}<div id="fb" class="feedback" hidden></div>`, { title: g.name });
    if (q.kind === 'spell') { wireSpell(); return; }
    if (q.kind === 'change') { wireChange(); return; }
    if (q.kind === 'steps') { wireSteps(); return; }
    if (canSpeak) $('#sayBtn').onclick = () => say(q.voice, q.speakParts || [[q.speak]]);
    if (q.kind === 'register') wireRegister();
    else screen.querySelectorAll('.choice').forEach((b) => { b.onclick = () => answerMC(b, q.choices[+b.dataset.i].value); });
    if (S.autoRead || q.autoSay) say(q.voice, q.speakParts || [[q.speak]]);
  }

  function wireRegister() {
    const redraw = () => {
      $('#matWrap').innerHTML = matHTML(R.counts, R.places, true);
      screen.querySelectorAll('.mat-bill').forEach((b) => {
        b.disabled = R.locked;
        b.onclick = () => { if (R.locked) return; R.counts[b.dataset.p]--; sfx.tap(); redraw(); };
      });
    };
    R.redraw = redraw;
    screen.querySelectorAll('.tray-btn').forEach((b) => {
      b.onclick = () => {
        if (R.locked) return;
        if (R.counts[b.dataset.p] >= (R.q.noHundreds ? 29 : 19)) return toast('That column is full!');
        R.counts[b.dataset.p]++; sfx.coin(); redraw();
      };
    });
    $('#clearBtn').onclick = () => { if (R.locked) return; R.counts = { h: 0, t: 0, o: 0 }; redraw(); };
    $('#payBtn').onclick = () => {
      if (R.locked) return;
      const paid = R.counts.h * 100 + R.counts.t * 10 + R.counts.o, n = R.q.n, d = digitsOf(n);
      if (paid === n) { onCorrect(); lockRegister(); return; }
      const target = R.q.noHundreds ? { h: 0, t: Math.floor(n / 10), o: n % 10 } : d;
      const need = R.places.filter((p) => target[p] || p !== 'h').map((p) => unit(target[p], p)).join(', ');
      const paidMsg = `You paid <b>${money(paid)}</b>. That's ${paid < n ? 'not enough' : 'too much'}.`;
      const revealed = onWrong(`${paidMsg} ${money(n)} needs ${need}.${pvChart(n)}`, {
        title: `Here's how to pay ${money(n)} 💡`,
        body: `${paidMsg} Now the counter shows the right money: <b>${need}</b>.`,
      });
      if (revealed) {
        R.counts = { ...target };
        redraw();
        lockRegister();
        $('#matWrap').classList.add('mat-answer');
      }
    };
  }

  // Once a register question is finished, make the controls look finished too.
  function lockRegister() {
    screen.querySelectorAll('.tray-btn, #clearBtn, #payBtn, .mat-bill').forEach((b) => { b.disabled = true; });
  }

  function answerMC(btn, value) {
    if (R.locked || btn.disabled) return;
    if (String(value) === String(R.q.answer)) {
      btn.classList.add('correct');
      onCorrect();
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      if (onWrong(R.q.hint)) {
        screen.querySelectorAll('.choice').forEach((b) => {
          if (String(R.q.choices[+b.dataset.i].value) === String(R.q.answer)) b.classList.add('reveal');
        });
      }
    }
  }

  const CHEERS = ['Amazing!', 'You got it!', 'Super shopper!', 'Fantastic!', 'Cha-ching!', 'Brilliant!', 'Nailed it!', 'Wow, great thinking!'];

  function onCorrect() {
    R.locked = true;
    const first = R.attempts === 0, earned = R.q.payout ? R.q.payout(first) : first ? 3 : 1;
    if (first) R.firstTries++;
    R.coins += earned;
    S.coins += earned;
    const change = R.test ? (save(), 0) : recordResult(R.id, first);
    sfx.good(); confetti();
    const ci = Math.floor(Math.random() * CHEERS.length), cheer = CHEERS[ci];
    const sold = R.q.kind === 'change' ? `<br>🛍️ Sold! ${first ? 'Right on the first try, so you got a tip!' : ''}` : '';
    showFeedback('good', `<div class="fb-title">${cheer} <span class="earned">+${earned} 🪙</span></div><div class="fb-body">${R.q.explain}${sold}</div>`);
    if (S.sound) setTimeout(() => say([`cheer/${ci}`], [[cheer]]), 350);
    if (change > 0) setTimeout(() => { sfx.fanfare(); toast(`🎉 Level up! Now playing <b>${levelInfo(R.id, levelOf(R.id)).label}</b>`); }, 700);
  }

  // Returns true when the answer is revealed (second miss).
  function onWrong(hint, reveal = {}) {
    R.attempts++;
    sfx.bad();
    const card = screen.querySelector('.play');
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    if (R.attempts === 1 && !R.test) {
      showFeedback('hint', `<div class="fb-title">${pick(['So close! Here is a clue:', 'Almost! Try again.', 'Hmm, not quite. Clue:'])}</div><div class="fb-body">${hint}</div>`, false);
      return false;
    }
    R.locked = true;
    if (!R.test) recordResult(R.id, false);
    showFeedback('reveal', `<div class="fb-title">${reveal.title || "Let's learn this one together 💡"}</div><div class="fb-body">${reveal.body || R.q.explain}</div>`);
    return true;
  }

  function showFeedback(kind, html, withNext = true) {
    const fb = $('#fb');
    fb.hidden = false;
    fb.className = `feedback fb-${kind}`;
    fb.innerHTML = `<div class="fb-guide">${avatar('md')}<div class="fb-text">${html}</div></div>` + (withNext ? `<button class="btn primary big" id="nextBtn">${R.index + 1 >= R.len || (R.id === 'sell' && !stockedSlots().length) ? 'Finish ➜' : R.id === 'sell' ? 'Next customer ➜' : 'Next ➜'}</button>` : '');
    if (withNext) $('#nextBtn').onclick = () => { sfx.tap(); R.index++; nextQuestion(); };
    (withNext ? $('#nextBtn') : fb).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderRoundEnd() {
    const g = GAMES[R.id], played = Math.max(1, R.index);
    const starsWon = R.firstTries >= played ? 3 : R.firstTries / played >= 0.6 ? 2 : 1;
    const bonus = 2 + starsWon * 2;
    S.coins += bonus;
    save();
    const msg = starsWon === 3 ? 'Perfect shopping trip!' : starsWon === 2 ? 'Great job!' : 'Nice work, keep practicing!';
    setScreen(`
      <section class="round-end">
        ${avatar('xl')}
        <div class="big-stars">${'<span>★</span>'.repeat(starsWon)}${'<span class="off">★</span>'.repeat(3 - starsWon)}</div>
        <h2>${msg}</h2>
        <p>You got <b>${R.firstTries} of ${played}</b> on the first try.</p>
        <div class="coin-total">🪙 ${R.coins} + ${bonus} bonus = <b>${R.coins + bonus} Sparkle Coins</b></div>
        <div class="actions">
          <button class="btn primary big" id="againBtn">Play ${g.name} again</button>
          <button class="btn ghost big" id="mallBtn">Back to the mall</button>
        </div>
      </section>`, { title: g.name });
    sfx.fanfare();
    if (starsWon === 3) confetti();
    $('#againBtn').onclick = () => startRound(R.id);
    $('#mallBtn').onclick = () => (g.home ? g.home() : renderMall());
    if (g.home) $('#mallBtn').textContent = g.homeLabel || `Back to the ${g.name}`;
    if (R.id === 'sell') {
      const more = stockedSlots().length > 0;
      $('#againBtn').textContent = more ? 'Serve more customers 🛎️' : 'Restock my shelves 📦';
      $('#againBtn').onclick = more ? startSelling : renderRoom;
    }
  }

  // ---------- Spelling (Letter Bead Bar) ----------
  // [bracketed] letters are the tricky part, highlighted when the answer is shown.
  // Each word has three sentences (each recorded), so she doesn't memorize them.
  // An optional 4th item is how to say the word on its own (“live” as in “I live here”, not “live music”).
  const SPELL_DEFAULT = [
    ['in[to]', ['We walked into the toy store.', 'Put the new shoes into the bag.', 'The puppy ran into the pet shop.'],
      '<b>Compound word!</b> Two small words make one big word: <b>in</b> + <b>to</b> = into.'],
    ['to[day]', ['The big sale is today!', 'Today we are going to the mall.', 'What should we buy today?'],
      '<b>Compound word!</b> Two small words make one big word: <b>to</b> + <b>day</b> = today.'],
    ['with[out]', ['Do not leave without your shopping bag.', 'I went to the mall without my coat.', 'Ice cream without sprinkles is still yummy.'],
      '<b>Compound word!</b> Two small words make one big word: <b>with</b> + <b>out</b> = without.'],
    ['some[thing]', ['I want to buy something special for Mom.', 'Something smells good at the bakery!', 'Is there something you need at the store?'],
      '<b>Compound word!</b> Two small words make one big word: <b>some</b> + <b>thing</b> = something.'],
    ['be[come]', ['When I grow up, I want to become a store owner.', 'The empty shop will become a bakery.', 'The puddle will become ice tonight.'],
      '<b>Compound word!</b> Two small words make one big word: <b>be</b> + <b>come</b> = become.'],
    ['up[on]', ['Once upon a time, there was a magic mall.', 'The cat jumped upon the counter.', 'The star sits upon the top of the tree.'],
      '<b>Compound word!</b> Two small words make one big word: <b>up</b> + <b>on</b> = upon.'],
    ['my[self]', ['I bought myself a new book.', 'I can carry this bag by myself.', 'I made myself a snack at the food court.'],
      '<b>Compound word!</b> Two small words make one big word: <b>my</b> + <b>self</b> = myself.'],
    ['every[body]', ['Everybody loves the ice cream shop.', 'Everybody got a balloon at the party.', 'Is everybody ready to go shopping?'],
      '<b>Compound word!</b> <b>every</b> + <b>body</b> = everybody. Don’t forget the <b>r</b> in every: e-v-e-r-y-b-o-d-y.'],
    ['every[one]', ['Everyone in line got a free sticker.', 'Everyone clapped at the magic show.', 'Say hello to everyone at the store.'],
      '<b>Compound word!</b> Two small words make one big word: <b>every</b> + <b>one</b> = everyone.'],
    ['may[be]', ['Maybe we can get pizza after shopping.', 'Maybe the toy store has a sale today.', 'I might buy the red one, or maybe the blue one.'],
      '<b>Compound word!</b> Two small words make one big word: <b>may</b> + <b>be</b> = maybe.'],
    ['out[side]', ['It is snowing outside the mall.', 'Dad is waiting outside the store.', 'Let us eat our lunch outside.'],
      '<b>Compound word!</b> Two small words make one big word: <b>out</b> + <b>side</b> = outside.'],
    ['basket[ball]', ['The sports store sells a new basketball.', 'I play basketball after school.', 'My brother wants new basketball shoes.'],
      '<b>Compound word!</b> <b>basket</b> + <b>ball</b> = basketball. It is one word, with no space and no capital letter.'],
    ['home[work]', ['I finish my homework before we go shopping.', 'I bought a new pencil for my homework.', 'Is your homework done yet?'],
      '<b>Compound word!</b> Two small words make one big word: <b>home</b> + <b>work</b> = homework.'],
    ['skate[board]', ['I want a pink skateboard for my birthday.', 'The skateboard has bright, shiny wheels.', 'He rode his skateboard to the park.'],
      '<b>Compound word!</b> Two small words make one big word: <b>skate</b> + <b>board</b> = skateboard.'],
    ['earth[qu]ake', ['An earthquake makes the ground shake.', 'We found a book about an earthquake at the bookstore.', 'The tall building is built strong for an earthquake.'],
      '<b>Compound word!</b> <b>earth</b> + <b>quake</b> = earthquake. Quake starts with <b>q-u</b>, like queen.'],
  ];
  const plainWord = (marked) => marked.replace(/[[\]]/g, '');
  const SPELL_INFO = Object.fromEntries(SPELL_DEFAULT.map(([m, ss, tip, sayAs]) => [plainWord(m).toLowerCase(), { marked: m, sentences: ss, tip, sayAs }]));

  // The active list: the default, or one a grown-up typed in ("word | sentence" per line).
  function spellWords() {
    const custom = Array.isArray(S.spellList) && S.spellList.length ? S.spellList : null;
    const rows = custom || SPELL_DEFAULT.map(([m, ss]) => [plainWord(m), ss[0]]);
    return rows.map(([word, sentence]) => {
      const info = SPELL_INFO[word.toLowerCase()] || {}, recorded = info.sentences || [];
      const first = sentence || recorded[0] || '';
      // A grown-up's own sentence replaces the built-in ones.
      const sentences = !recorded.length || first !== recorded[0] ? [first] : recorded;
      return { word, sentence: first, sentences, recorded: !!recorded.length && recorded[0] === first, tip: info.tip || '', marked: info.marked || word, sayAs: info.sayAs || word };
    });
  }
  const markHTML = (marked) => escapeHTML(marked).replace(/\[([^\]]*)\]/g, '<mark>$1</mark>');
  const sayWord = (w, s) => (s ? [[w.sayAs, 0.75], [s, 0.9], [w.sayAs, 0.75]] : [[w.sayAs, 0.75], [w.sayAs, 0.75]]);
  // The recorded dictation only matches if the sentence is one that was recorded.
  const spellVoice = (w, i) => (w.recorded ? [`spell/${w.word.toLowerCase()}${i ? `-${i + 1}` : ''}`] : null);

  function pickSpellWord() {
    const list = spellWords(), used = (R && R.used) || [];
    let pool = list.filter((w) => !used.includes(w.word));
    if (!pool.length) pool = list;
    // Words missed more often come up more often.
    const weight = (w) => { const st = S.spell[w.word.toLowerCase()]; return 1 + (st ? (st.total - st.right) * 2 : 1); };
    let r = Math.random() * pool.reduce((a, w) => a + weight(w), 0);
    for (const w of pool) { r -= weight(w); if (r <= 0) return w; }
    return pool[pool.length - 1];
  }

  function spellQuestion(w, peek) {
    const i = rand(0, w.sentences.length - 1), sentence = w.sentences[i];
    return {
      kind: 'spell', w, peek, sentence, speakParts: sayWord(w, sentence), speak: `${w.word}. ${sentence} ${w.word}.`,
      voice: spellVoice(w, i), slowVoice: [`slow/${w.word.toLowerCase()}`],
      explain: `<span class="spelled">${markHTML(w.marked)}</span>${w.tip ? `<br>${w.tip}` : ''}`,
    };
  }

  function recordSpell(word, ok, typed) {
    const k = word.toLowerCase(), st = S.spell[k] || (S.spell[k] = { right: 0, total: 0 });
    st.total++;
    if (ok) st.right++; else st.last = typed;
    save();
  }

  const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const BEAD_COLORS = ['#ff8cbf', '#b79bff', '#5ed8c6', '#fcd05b', '#fdae72', '#93c3fd'];
  const beadColor = (ch) => BEAD_COLORS[(ch.charCodeAt(0) - 97 + 60) % BEAD_COLORS.length];

  function spellBody(q) {
    const keys = KEY_ROWS.map((row) => `<div class="key-row">${[...row].map((ch) =>
      `<button class="bead-key" data-ch="${ch}" style="--bead:${beadColor(ch)}" aria-label="${ch}">${ch}</button>`).join('')}</div>`).join('');
    const listen = canSpeak ? `
      <div class="listen-row">
        <button class="btn listen" id="hearBtn">🔊 Hear the word</button>
        <button class="btn ghost slow" id="slowBtn">🐢 Slowly</button>
      </div>` : '';
    const peek = q.peek ? `<div class="peek" id="peek"><small>Look closely, then spell it!</small><span class="peek-word">${markHTML(q.w.marked)}</span><small>${escapeHTML(q.sentence)}</small></div>` : '';
    return `
      <div class="play spell">
        <div class="q-card">
          <p class="prompt">📿 A customer wants a bracelet that spells the word you hear.</p>
          ${listen}${peek}
        </div>
        <div class="bracelet" id="bracelet"></div>
        <div class="keyboard">${keys}</div>
        <div class="actions">
          <button class="btn ghost" id="backBtn">⌫ Take off a bead</button>
          <button class="btn primary" id="doneBtn">Done ✔</button>
        </div>
      </div>`;
  }

  function drawBracelet(marks) {
    const typed = R.typed;
    const beads = [...typed].map((ch, i) => `<span class="bead ${marks ? (marks[i] ? 'ok' : 'bad') : ''}" style="--bead:${beadColor(ch.toLowerCase())}">${escapeHTML(ch)}</span>`).join('');
    $('#bracelet').innerHTML = `<span class="clasp"></span>${beads || '<span class="bracelet-empty">Tap the letter beads to spell the word</span>'}<span class="clasp"></span>`;
  }

  function wireSpell() {
    const q = R.q;
    R.typed = '';
    drawBracelet();
    const add = (ch) => {
      if (R.locked || R.typed.length >= 14) return;
      const peek = $('#peek');
      if (peek) peek.classList.add('covered');
      R.typed += ch; sfx.tap(); drawBracelet();
    };
    const back = () => { if (R.locked || !R.typed) return; R.typed = R.typed.slice(0, -1); drawBracelet(); };
    const done = () => {
      if (R.locked) return;
      if (!R.typed) return toast('Tap some letter beads first!');
      const typed = R.typed, target = q.w.word.toLowerCase();
      if (typed.toLowerCase() === target) {
        recordSpell(q.w.word, R.attempts === 0 || R.test, typed);
        R.typed = q.w.word; drawBracelet([...q.w.word].map(() => true));
        if (R.test) R.results.push({ word: q.w.word, typed, ok: true });
        lockSpell(); onCorrect();
        return;
      }
      const marks = [...typed].map((ch, i) => ch.toLowerCase() === target[i]);
      drawBracelet(marks);
      const right = marks.filter(Boolean).length;
      const hint = `The word has <b>${target.length}</b> letter${target.length === 1 ? '' : 's'}. ${right ? `The <span class="ok-txt">green</span> beads are in the right spot.` : ''} Listen again and fix the <span class="bad-txt">red</span> beads.${q.w.tip ? `<br>💡 ${q.w.tip}` : ''}`;
      const revealed = onWrong(hint, {
        title: `It's spelled like this 💡`,
        body: `You spelled <s>${escapeHTML(typed)}</s>. ${q.explain}`,
      });
      if (revealed) {
        recordSpell(q.w.word, false, typed);
        if (R.test) R.results.push({ word: q.w.word, typed, ok: false });
        R.typed = q.w.word; drawBracelet([...q.w.word].map(() => true));
        lockSpell();
      } else say(q.slowVoice, [[q.w.sayAs, 0.75]]);
    };
    screen.querySelectorAll('.bead-key').forEach((b) => { b.onclick = () => add(b.dataset.ch); });
    $('#backBtn').onclick = back;
    $('#doneBtn').onclick = done;
    R.keyHandler = (e) => {
      if (/^[a-z]$/i.test(e.key)) add(e.key.toLowerCase());
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Enter') done();
    };
    if (canSpeak) {
      $('#hearBtn').onclick = () => say(q.voice, q.speakParts);
      $('#slowBtn').onclick = () => say(q.slowVoice, [[q.w.sayAs, 0.45]]);
      say(q.voice, q.speakParts);
    }
  }

  function lockSpell() {
    screen.querySelectorAll('.bead-key, #backBtn, #doneBtn').forEach((b) => { b.disabled = true; });
    const peek = $('#peek');
    if (peek) peek.classList.remove('covered');
  }

  function renderSpellHome() {
    const words = spellWords(), g = GAMES.spelling, lv = levelOf('spelling');
    const chips = words.map((w, i) => {
      const st = S.spell[w.word.toLowerCase()];
      const cls = !st ? '' : st.right === st.total ? 'ok' : st.right / st.total >= 0.5 ? 'mid' : 'low';
      return `<button class="word-chip ${cls}" data-i="${i}">${canSpeak ? '🔊 ' : ''}${escapeHTML(w.word)}</button>`;
    }).join('');
    setScreen(`
      <section class="spell-home">
        <div class="guide">${avatar('lg')}<p class="bubble">Customers want bracelets with your spelling words! Listen, then spell with beads. 📿</p></div>
        <div class="spell-modes">
          <button class="mode-card c-pink" id="practiceBtn"><span class="mode-emoji">📿</span><b>Practice</b><small>5 words with clues · ${g.levels[lv].label}</small></button>
          <button class="mode-card c-purple" id="testBtn"><span class="mode-emoji">📝</span><b>Practice test</b><small>All ${words.length} words, one try each, just like Friday</small></button>
        </div>
        <h3>Study the list</h3>
        <p class="subtle">Tap a word to hear it in a sentence. Colors show how you're doing: <span class="ok-txt">green</span> = always right, <span class="mid-txt">yellow</span> = sometimes, <span class="bad-txt">red</span> = needs practice.</p>
        <div class="word-chips">${chips}</div>
      </section>`, { title: g.name });
    $('#practiceBtn').onclick = () => { sfx.tap(); startRound('spelling'); };
    $('#testBtn').onclick = () => { sfx.tap(); startSpellTest(); };
    screen.querySelectorAll('.word-chip').forEach((b) => { b.onclick = () => { const w = words[+b.dataset.i]; say(spellVoice(w, 0), sayWord(w, w.sentence)); }; });
  }

  function renderTestEnd() {
    const n = R.results.length, right = R.results.filter((r) => r.ok).length;
    const bonus = right * 2;
    S.coins += bonus;
    save();
    const pct = n ? right / n : 0;
    const msg = pct === 1 ? 'Perfect! You are ready for Friday! 🎉' : pct >= 0.8 ? 'Great job! Almost there!' : 'Good practice! Keep going!';
    const rows = R.results.map((r) => `<li class="${r.ok ? 'ok' : 'bad'}"><span>${r.ok ? '✔' : '✘'}</span><b>${escapeHTML(r.word)}</b>${r.ok ? '' : ` <s>${escapeHTML(r.typed)}</s>`}</li>`).join('');
    setScreen(`
      <section class="round-end test-end">
        ${avatar('xl')}
        <h2>${msg}</h2>
        <p>You spelled <b>${right} of ${n}</b> words correctly.</p>
        <ul class="test-results">${rows}</ul>
        <div class="coin-total">🪙 ${R.coins} + ${bonus} bonus = <b>${R.coins + bonus} Sparkle Coins</b></div>
        <div class="actions">
          <button class="btn primary big" id="againBtn">Take the test again</button>
          <button class="btn ghost big" id="mallBtn">Back to the Letter Bead Bar</button>
        </div>
      </section>`, { title: 'Practice test' });
    sfx.fanfare();
    if (pct === 1) confetti();
    $('#againBtn').onclick = startSpellTest;
    $('#mallBtn').onclick = renderSpellHome;
  }

  // ---------- Step-by-step questions (Receipt Counter, Display Window) ----------
  // A "steps" question is a list of steps with blanks she fills using the keypad.
  // Level 1 ("Learn") walks through the book's method one step at a time, with hints
  // that teach the method rather than the answer. Higher levels are a single step with
  // no hints: a miss gets "check your work", a second miss shows the worked solution.

  const bx = (id, cls = '') => `<button class="bx ${cls}" data-b="${id}" aria-label="Answer box"></button>`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function addCols(a, b) {
    const A = digitsOf(a), B = digitsOf(b), out = {};
    let carry = 0;
    for (const p of ['o', 't', 'h']) {
      const tot = A[p] + B[p] + carry;
      out[p] = { a: A[p], b: B[p], cin: carry, tot, digit: tot % 10, cout: Math.floor(tot / 10) };
      carry = out[p].cout;
    }
    return out;
  }

  // kind: none | ones | tens | both (which columns regroup). bLen: digits in the second number.
  function genAdd(kind, bLen) {
    if (kind === 'tens' && bLen === 1) bLen = 2;
    for (let i = 0; i < 5000; i++) {
      const a = rand(100, 899);
      const b = bLen === 1 ? rand(1, 9) : bLen === 2 ? rand(10, 99) : rand(100, 899);
      if (a + b > 999) continue;
      const c = addCols(a, b), ro = c.o.cout > 0, rt = c.t.cout > 0;
      if ((kind === 'none' && !ro && !rt) || (kind === 'ones' && ro && !rt) || (kind === 'tens' && !ro && rt) || (kind === 'both' && ro && rt)) {
        return { a, b, s: a + b, c };
      }
    }
    return { a: 347, b: 129, s: 476, c: addCols(347, 129) };
  }

  // The book's worked solution, line by line.
  function workedAdd(a, b) {
    const c = addCols(a, b), lines = [];
    const plus = (p) => `${c[p].cin ? `${unit(1, p)} + ` : ''}${unit(c[p].a, p)} + ${unit(c[p].b, p)}`;
    lines.push(`<b>Add the ones.</b> ${unit(c.o.a, 'o')} + ${unit(c.o.b, 'o')} = ${unit(c.o.tot, 'o')}${c.o.cout ? `. <b>Regroup:</b> ${c.o.tot} ones = 1 ten ${unit(c.o.digit, 'o')}` : ''}.`);
    lines.push(`<b>Add the tens.</b> ${plus('t')} = ${unit(c.t.tot, 't')}${c.t.cout ? `. <b>Regroup:</b> ${c.t.tot} tens = 1 hundred ${unit(c.t.digit, 't')}` : ''}.`);
    lines.push(`<b>Add the hundreds.</b> ${plus('h')} = ${unit(c.h.tot, 'h')}.`);
    lines.push(`So, ${a} + ${b} = <b>${a + b}</b>.`);
    return `<ol class="worked">${lines.map((l) => `<li>${l}</li>`).join('')}</ol>`;
  }

  // Column addition grid. opts.fill: answer places shown (guided); opts.carry: carries shown;
  // opts.input: answer row (and carry row) are boxes; opts.hide: { a: [places], b: [places] } become boxes.
  function addGrid(a, b, opts = {}) {
    const c = addCols(a, b), A = digitsOf(a), B = digitsOf(b), places = ['h', 't', 'o'];
    const hide = opts.hide || { a: [], b: [] };
    const digitCell = (n, len, p, row) => {
      if (hide[row] && hide[row].includes(p)) return `<span class="g-cell">${bx(`${row}${p}`, 'g')}</span>`;
      const show = p === 'o' || (p === 't' && len >= 2) || (p === 'h' && len >= 3);
      return `<span class="g-cell">${show ? n : ''}</span>`;
    };
    const len = (n) => String(n).length;
    const carryCell = (p) => {
      if (p === 'o') return '<span class="g-cell g-carry"></span>';
      const from = p === 't' ? 'o' : 't';
      if (opts.input) return `<span class="g-cell g-carry">${bx(`c${p}`, 'carry')}</span>`;
      return `<span class="g-cell g-carry">${opts.carry && opts.carry.includes(p) && c[from].cout ? '1' : ''}</span>`;
    };
    const ansCell = (p) => {
      if (opts.input) return `<span class="g-cell">${bx(`s${p}`, 'g')}</span>`;
      const shown = opts.fill && opts.fill.includes(p);
      return `<span class="g-cell g-ans">${shown ? c[p].digit : ''}</span>`;
    };
    return `<div class="add-grid" aria-label="${a} plus ${b}">
      <span class="g-cell"></span>${places.map((p) => `<span class="g-cell g-head pv-${p}">${PLACE[p].name}</span>`).join('')}
      <span class="g-cell"></span>${places.map(carryCell).join('')}
      <span class="g-cell"></span>${places.map((p) => digitCell(A[p], len(a), p, 'a')).join('')}
      <span class="g-cell g-sign">+</span>${places.map((p) => digitCell(B[p], len(b), p, 'b')).join('')}
      <span class="g-line"></span>
      <span class="g-cell"></span>${places.map(ansCell).join('')}
    </div>`;
  }

  // Both numbers as money in a place-value chart (the book's base 10 blocks).
  function addMat(a, b) {
    const A = digitsOf(a), B = digitsOf(b);
    const row = (D, n) => `<div class="am-label">${n}</div>` + ['h', 't', 'o'].map((p) => `<div class="am-cell pv-${p}">${Array.from({ length: D[p] }, () => billHTML(p, 'sm')).join('')}</div>`).join('');
    return `<div class="add-mat">
      <div></div>${['h', 't', 'o'].map((p) => `<div class="pv-head am-head pv-${p}">${PLACE[p].name}</div>`).join('')}
      ${row(A, a)}<div class="am-split"></div>${row(B, b)}
    </div>`;
  }

  const RECEIPT_STORIES = [
    (a, b) => ({ text: `The bakery sold ${a} cupcakes in the morning and ${b} cupcakes in the afternoon. How many cupcakes did it sell in all?`, why: 'In all means put them together, so add.' }),
    (a, b) => ({ text: `On Saturday, ${a} shoppers visited the toy store. On Sunday, ${b} more shoppers visited than on Saturday. How many shoppers visited on Sunday?`, why: `Sunday had ${b} <b>more</b> than Saturday, so add.` }),
    (a, b) => ({ text: `The shoe store sold ${a} pairs of shoes on Monday. It sold ${b} fewer pairs on Monday than on Tuesday. How many pairs did it sell on Tuesday?`, why: `Monday had <b>fewer</b>, so Tuesday had <b>more</b>. Add to find Tuesday.` }),
    (a, b) => ({ text: `The craft store has ${a} red beads and ${b} blue beads. How many beads does it have altogether?`, why: 'Altogether means put them together, so add.' }),
    (a, b) => ({ text: `${pick(['Mia', 'Ava', 'Zoe', 'Lily'])} has ${a} stickers. She buys ${b} more stickers at the mall. How many stickers does she have now?`, why: 'She gets more, so add.' }),
    (a, b) => ({ text: `The book store sold ${a} books last week. This week it sold ${b} more books than last week. How many books did it sell this week?`, why: `This week was ${b} <b>more</b>, so add.` }),
    (a, b) => ({ text: `The pet store has ${a} goldfish and ${b} guppies. How many fish does it have in all?`, why: 'In all means put them together, so add.' }),
    (a, b) => ({ text: `The food court sold ${a} pretzels on Friday and ${b} pretzels on Saturday. How many pretzels did it sell on both days?`, why: 'Both days together means add.' }),
    (a, b) => ({ text: `The movie theatre had ${a} people at the first show. The second show had ${b} more people than the first show. How many people were at the second show?`, why: `The second show had ${b} <b>more</b>, so add.` }),
    (a, b) => ({ text: `The game store had ${a} video games. A truck brought ${b} more. How many video games does the store have now?`, why: 'More games came in, so add.' }),
    (a, b) => ({ text: `${pick(['Hannah', 'Maya', 'Emma', 'Nia'])} saved $${a}. Her grandma gave her $${b} more. How much money does she have now?`, why: 'She got more money, so add.' }),
    (a, b) => ({ text: `The flower shop sold ${a} roses and ${b} tulips. How many flowers did it sell altogether?`, why: 'Altogether means put them together, so add.' }),
    (a, b) => ({ text: `The sports store sold ${a} soccer balls in May. In May it sold ${b} fewer than in June. How many soccer balls did it sell in June?`, why: `May had <b>fewer</b>, so June had <b>more</b>. Add to find June.` }),
    (a, b) => ({ text: `The candy store has ${a} red lollipops and ${b} green lollipops. How many lollipops are there in all?`, why: 'In all means put them together, so add.' }),
    (a, b) => ({ text: `The parking lot had ${a} cars in the morning. Then ${b} more cars parked. How many cars are in the lot now?`, why: 'More cars came, so add.' }),
    (a, b) => ({ text: `The art store sold ${a} crayons on Tuesday. On Wednesday it sold ${b} more crayons than on Tuesday. How many crayons did it sell on Wednesday?`, why: `Wednesday was ${b} <b>more</b>, so add.` }),
    (a, b) => ({ text: `The mall gave out ${a} balloons at the front door and ${b} balloons at the back door. How many balloons did it give out in all?`, why: 'In all means put them together, so add.' }),
    (a, b) => ({ text: `The jewellery stand has ${a} rings. It gets ${b} more rings in a delivery. How many rings does it have now?`, why: 'More rings came, so add.' }),
  ];

  function receiptQuestion(level) {
    const [i1, i2] = items(2).map(({ emoji, name }) => ({ e: emoji, name }));
    const receipt = (a, b) => `<div class="receipt">
      <div class="r-line"><span>${i1.e} ${i1.name}</span><b>${money(a)}</b></div>
      <div class="r-line"><span>${i2.e} ${i2.name}</span><b>${money(b)}</b></div>
      <div class="r-line r-total"><span>Total</span><b>?</b></div></div>`;

    if (level <= 1) {
      const kind = pick(['none', 'ones', 'ones', 'tens', 'both', 'both']);
      const { a, b, s, c } = genAdd(kind, pick([1, 2, 3, 3, 3]));
      const steps = [];
      steps.push({
        text: `<b>Add the ones.</b><br>${unit(c.o.a, 'o')} + ${unit(c.o.b, 'o')} = ${bx('o1')} ones`,
        blanks: [{ id: 'o1', ans: c.o.tot }], voice: ['line/add-ones'], speak: 'Add the ones.',
        hint: Math.min(c.o.a, c.o.b) === 0
          ? 'Look at the ones column. Adding 0 ones does not change the number of ones!'
          : `Look at the ones column. Start at ${Math.max(c.o.a, c.o.b)} and count on ${Math.min(c.o.a, c.o.b)} more. You can count the $1 coins!`,
        reveal: `${unit(c.o.a, 'o')} + ${unit(c.o.b, 'o')} = ${unit(c.o.tot, 'o')}.`, show: { fill: c.o.cout ? [] : ['o'] },
      });
      if (c.o.cout) {
        steps.push({
          text: `<b>Regroup the ones.</b><br>${c.o.tot} ones = ${bx('o2')} ten ${bx('o3')} ones`,
          blanks: [{ id: 'o2', ans: 1 }, { id: 'o3', ans: c.o.digit }], voice: ['line/add-regroup-ones'], speak: 'Regroup the ones. Ten ones make one ten.',
          hint: `Every 10 ones make 1 ten. Take a group of 10 out of ${c.o.tot} ones. How many groups of 10, and how many ones are left?`,
          reveal: `${c.o.tot} ones = 1 ten ${unit(c.o.digit, 'o')}. The ${c.o.digit} goes in the ones place, and a small 1 goes above the tens.`,
          show: { fill: ['o'], carry: ['t'] },
        });
      }
      steps.push({
        text: `<b>Add the tens.</b><br>${c.t.cin ? '1 ten + ' : ''}${unit(c.t.a, 't')} + ${unit(c.t.b, 't')} = ${bx('t1')} tens`,
        blanks: [{ id: 't1', ans: c.t.tot }], voice: ['line/add-tens'], speak: 'Add the tens.',
        hint: `Count the $10 bills in the tens column${c.t.cin ? ', and don\'t forget the 1 ten you regrouped' : ''}.`,
        reveal: `${c.t.cin ? '1 ten + ' : ''}${unit(c.t.a, 't')} + ${unit(c.t.b, 't')} = ${unit(c.t.tot, 't')}.`,
        show: { fill: c.t.cout ? ['o'] : ['o', 't'], carry: ['t'] },
      });
      if (c.t.cout) {
        steps.push({
          text: `<b>Regroup the tens.</b><br>${c.t.tot} tens = ${bx('t2')} hundred ${bx('t3')} tens`,
          blanks: [{ id: 't2', ans: 1 }, { id: 't3', ans: c.t.digit }], voice: ['line/add-regroup-tens'], speak: 'Regroup the tens. Ten tens make one hundred.',
          hint: `Every 10 tens make 1 hundred. Take a group of 10 tens out of ${c.t.tot} tens. How many tens are left?`,
          reveal: `${c.t.tot} tens = 1 hundred ${unit(c.t.digit, 't')}. The ${c.t.digit} goes in the tens place, and a small 1 goes above the hundreds.`,
          show: { fill: ['o', 't'], carry: ['t', 'h'] },
        });
      }
      steps.push({
        text: `<b>Add the hundreds.</b><br>${c.h.cin ? '1 hundred + ' : ''}${unit(c.h.a, 'h')} + ${unit(c.h.b, 'h')} = ${bx('h1')} hundreds`,
        blanks: [{ id: 'h1', ans: c.h.tot }], voice: ['line/add-hundreds'], speak: 'Add the hundreds.',
        hint: `Count the $100 bills${c.h.cin ? ', and add the 1 hundred you regrouped' : ''}.`,
        reveal: `${c.h.cin ? '1 hundred + ' : ''}${unit(c.h.a, 'h')} + ${unit(c.h.b, 'h')} = ${unit(c.h.tot, 'h')}.`,
        show: { fill: ['o', 't', 'h'], carry: ['t', 'h'] },
      });
      steps.push({
        text: `So, ${a} + ${b} = ${bx('tot')}`,
        blanks: [{ id: 'tot', ans: s }], voice: ['line/add-total'], speak: 'Now write the total.',
        hint: 'Read the answer row from left to right: hundreds, tens, then ones.',
        reveal: `${a} + ${b} = ${s}.`, show: { fill: ['o', 't', 'h'], carry: ['t', 'h'] },
      });
      return {
        kind: 'steps', guided: true, steps, nums: { a, b, s },
        prompt: `Add up the receipt, one step at a time.`,
        board: (st) => `${receipt(a, b)}${addGrid(a, b, (steps[Math.max(0, st - 1)] || {}).show && st > 0 ? steps[st - 1].show : {})}${addMat(a, b)}`,
        explain: workedAdd(a, b),
      };
    }

    // Thinking Cap: missing digits (level 4).
    if (level >= 4 && Math.random() < 0.6) {
      const { a, b, s } = genAdd(pick(['ones', 'tens', 'both', 'both']), 3);
      const row = pick(['a', 'b', 'b']);
      const hidden = shuffle(['h', 't', 'o']).slice(0, rand(1, 3));
      const D = digitsOf(row === 'a' ? a : b);
      const order = ['o', 't', 'h'].filter((p) => hidden.includes(p));
      const miss = variant([
        ['Thinking Cap! What are the missing numbers?', 'line/add-missing'],
        ['Thinking Cap! Some digits fell off the receipt. Which digits are missing?', 'line/add-missing-2'],
        ['Thinking Cap! Find the hidden digits that make the addition true.', 'line/add-missing-3'],
      ]);
      return {
        kind: 'steps', guided: false, nums: { a, b, s, row, hidden },
        prompt: miss[0],
        steps: [{
          text: 'Fill in the missing digits so the addition is correct.',
          blanks: order.map((p) => ({ id: `${row}${p}`, ans: D[p] })), voice: [miss[1]], speak: plain(miss[0]),
        }],
        board: () => `<div class="thinking">🧢</div>${addGrid(a, b, { hide: { [row]: hidden }, fill: ['o', 't', 'h'], carry: [] })}`,
        explain: `${a} + ${b} = ${s}.${workedAdd(a, b)}`,
      };
    }

    // Word problems (levels 3 and 4).
    if (level >= 3 && Math.random() < 0.4) {
      const { a, b, s } = genAdd(pick(['ones', 'tens', 'both', 'both']), pick([2, 3, 3]));
      const story = pick(RECEIPT_STORIES)(a, b);
      return {
        kind: 'steps', guided: false, nums: { a, b, s },
        prompt: '📖 Shopping story. Read it, then solve it.',
        steps: [{ text: `<p class="story">${story.text}</p><div class="story-ans">Answer: ${bx('ans')}</div>`, blanks: [{ id: 'ans', ans: s }], speak: story.text }],
        board: () => '',
        explain: `${story.why}<br>${a} + ${b} = <b>${s}</b>.${workedAdd(a, b)}`,
      };
    }

    // On your own: the whole column (levels 2+).
    const kind = level <= 2 ? pick(['none', 'ones', 'ones', 'tens', 'tens']) : pick(['ones', 'tens', 'both', 'both', 'both']);
    const { a, b, s } = genAdd(kind, level <= 2 ? pick([2, 3]) : 3);
    const [ownPrompt, ownVoice, ownSpeak] = variant([
      ['Add up the receipt. Write the total in the boxes.', 'line/add-own', 'Add the two prices. Remember to regroup when a column makes ten or more.'],
      ['What is the total? Add the two prices.', 'line/add-own-2', 'What is the total? Add the two prices, starting with the ones.'],
      ['The cashier needs the total. Add it up!', 'line/add-own-3', 'The cashier needs your help. Add up the receipt, and remember to regroup.'],
    ]);
    return {
      kind: 'steps', guided: false, nums: { a, b, s },
      prompt: ownPrompt,
      steps: [{
        text: 'Write each digit of the total. You can write any regrouped 1s in the small boxes.',
        blanks: [{ id: 'so', ans: digitsOf(s).o }, { id: 'st', ans: digitsOf(s).t }, { id: 'sh', ans: digitsOf(s).h }, { id: 'ct', ans: null }, { id: 'ch', ans: null }],
        voice: [ownVoice], speak: ownSpeak,
      }],
      board: () => `${receipt(a, b)}${addGrid(a, b, { input: true })}`,
      explain: workedAdd(a, b),
    };
  }

  // ----- Display Window: addition and subtraction patterns (Chapter 2 Lesson 5, Chapter 3 Lesson 6) -----
  // A pattern goes up (add) or down (subtract) by the same jump each time. k is that jump with
  // its sign: +5 for "add 5", -5 for "subtract 5". The book: "This is a decreasing pattern. Each
  // number is 2 less than the number before it. Pattern rule: Start at 96, and subtract 2 each time."
  const PAT_EMOJI = ['🎁', '🧁', '👜', '⭐', '🌸', '🧸', '🍩', '🎈', '💎', '🦋', '🍓', '🎀', '🌈', '🐠', '🍪', '👑', '🌻', '🦄'];
  // Where the number patterns show up in the mall.
  const PAT_UP = ['The sale sign numbers grow in a pattern!', 'The parking spots are numbered in a pattern!',
    'The lockers at the ice rink are numbered in a pattern!', 'The raffle tickets are numbered in a pattern!',
    'The prize counter points grow in a pattern!', 'The elevator buttons skip in a pattern!'];
  const PAT_DOWN = ['The sale prices drop in a pattern!', 'The countdown to the big sale goes down in a pattern!',
    'The parking spots are numbered in a pattern!', 'The cupcakes left at the bakery go down in a pattern!',
    'The lockers at the ice rink are numbered in a pattern!', 'The gift cards left at the desk go down in a pattern!'];
  const CODE_JOBS = ['number the sale tags', 'count the shopping carts', 'number the raffle tickets', 'count the gift boxes', 'number the parking spots', 'count coins in the fountain'];
  const opWord = (k) => (k > 0 ? 'add' : 'subtract');
  const opSign = (k) => (k > 0 ? '+' : '−');
  const patRule = (s, k) => `Pattern rule: Start at ${s}, and ${opWord(k)} ${Math.abs(k)} each time.`;
  const patTerms = (s, k, n) => Array.from({ length: n }, (_, i) => s + i * k);

  // A start for n terms with jump k that stays between 0 and 999.
  function patStart(k, n, level) {
    const span = Math.abs(k) * (n - 1);
    if (k > 0) {
      let s; do { s = level <= 1 ? pick([0, rand(1, 60), rand(100, 400), rand(1, 8) * 100]) : rand(0, 800); } while (s + span > 999);
      return s;
    }
    let s; do { s = level <= 1 ? pick([rand(span, span + 60), rand(1, 9) * 100, rand(span, 999), 1000]) : pick([rand(span, 999), rand(span, 999), 1000]); } while (s - span < 0);
    return s;
  }

  function seqBoard(terms, k, shown, opts = {}) {
    return `<div class="seq">${terms.map((t, i) => `${i ? `<span class="jump">${opts.hideJump ? '?' : `${opSign(k)}${Math.abs(k)}`}</span>` : ''}<span class="seq-term">${shown.includes(i) ? t : bx(`n${i}`)}</span>`).join('')}</div>`;
  }

  // The book's number line: smallest number on the left, jumps drawn as arcs.
  function patLine(terms, k, shown, hideJump) {
    const n = terms.length, W = 520, x = (p) => 36 + p * ((W - 72) / (n - 1));
    const pos = (i) => (k > 0 ? i : n - 1 - i);
    const arcs = terms.slice(1).map((_, i) => {
      const x1 = x(pos(i)), x2 = x(pos(i + 1)), mid = (x1 + x2) / 2, dir = x2 > x1 ? 1 : -1;
      return `<path d="M${x1} 58 Q${mid} 18 ${x2 - dir * 4} 56" fill="none" stroke="#ec4899" stroke-width="2.5"/>
        <path d="M${x2 - dir * 4} 56 l${-dir * 9} -5 M${x2 - dir * 4} 56 l${-dir * 2} -10" stroke="#ec4899" stroke-width="2.5" fill="none"/>
        <text x="${mid}" y="30" text-anchor="middle" class="pl-jump">${hideJump ? '?' : `${opSign(k)}${Math.abs(k)}`}</text>`;
    }).join('');
    const ticks = terms.map((t, i) => `<line x1="${x(pos(i))}" y1="62" x2="${x(pos(i))}" y2="78" stroke="#3b1f4a" stroke-width="2.5"/>
      <text x="${x(pos(i))}" y="100" text-anchor="middle" class="${shown.includes(i) ? 'pl-num' : 'pl-q'}">${shown.includes(i) ? t : '?'}</text>`).join('');
    return `<svg class="pat-line" viewBox="0 0 ${W} 110" role="img" aria-label="Number line">
      <line x1="12" y1="70" x2="${W - 12}" y2="70" stroke="#3b1f4a" stroke-width="2.5"/>
      <path d="M12 70 l10 -6 v12 z M${W - 12} 70 l-10 -6 v12 z" fill="#3b1f4a"/>${arcs}${ticks}</svg>`;
  }

  function figuresBoard(start, d, emoji, count, guided) {
    const fig = (n) => {
      const total = start + (n - 1) * d;
      const items = Array.from({ length: total }, (_, i) => `<span class="fig-item ${guided && i >= start ? `grow g${Math.floor((i - start) / d) % 3}` : ''}">${emoji}</span>`).join('');
      return `<div class="fig"><div class="fig-items">${items}</div><small>Figure ${n}</small></div>`;
    };
    return `<div class="figs">${Array.from({ length: count }, (_, i) => fig(i + 1)).join('')}<div class="fig fig-q">?</div></div>`;
  }

  function figTable(start, d, emoji, asked) {
    return `<table class="fig-table"><tr><th>Figure number</th><th>Number of ${emoji}</th></tr>${[1, 2, 3, 4, 5].map((n) => `<tr><td>${n}</td><td>${asked.includes(n) ? bx(`f${n}`) : start + (n - 1) * d}</td></tr>`).join('')}</table>`;
  }

  // SET / REPEAT / ADD or SUBTRACT / OUTPUT, like the book.
  function codeBoard(s, k, r, opts = {}) {
    const outs = Array.from({ length: r }, (_, i) => s + (i + 1) * k);
    const val = (id, v, show) => (show ? `<b>${v}</b>` : bx(id));
    const op = k > 0 ? `ADD ${val('cd', k, !opts.askAdd)} to <i>Value</i>` : `SUBTRACT ${val('cd', -k, !opts.askAdd)} from <i>Value</i>`;
    return `<div class="code">
      <div class="code-block set">SET <i>Value</i> to ${val('cs', s, !opts.askSet)}</div>
      <div class="code-loop"><div class="code-repeat">REPEAT ${opts.askRepeat ? bx('rr') : `<b>${r}</b>`}</div>
        <div class="code-body"><div class="code-block add">${op}</div><div class="code-block out">OUTPUT <i>Value</i></div></div></div>
      ${opts.outputs === false ? '' : `<div class="code-outs"><small>Outputs:</small>${outs.map((o, i) => `<span class="seq-term">${(opts.shownOuts || []).includes(i) ? o : bx(`o${i}`)}</span>`).join('')}</div>`}
    </div>`;
  }

  // Story problems that use a subtraction pattern (Lesson 6).
  const PAT_STORIES = [
    (s, d, n) => ({ text: `The bakery has ${s} cupcakes at the start of the day. Every hour, it sells ${d} cupcakes. How many cupcakes will be left in ${n} hours?`, unit: 'cupcakes' }),
    (s, d, n) => ({ text: `The toy store has ${s} balloons. Every day, it gives away ${d} balloons. How many balloons will be left after ${n} days?`, unit: 'balloons' }),
    (s, d, n) => ({ text: `${pick(['Hannah', 'Mia', 'Zoe', 'Nia'])} has ${s} arcade tickets. Each game costs ${d} tickets. How many tickets will she have left after ${n} games?`, unit: 'tickets' }),
    (s, d, n) => ({ text: `The food court has ${s} paper cups. Every hour, shoppers use ${d} cups. How many cups will be left in ${n} hours?`, unit: 'cups' }),
    (s, d, n) => ({ text: `The gift card desk has ${s} gift cards. Every day, it sells ${d} of them. How many gift cards will be left after ${n} days?`, unit: 'gift cards' }),
  ];

  function patternQuestion(level) {
    const down = Math.random() < 0.6; // subtraction patterns are this week's lesson
    const type = level <= 1 ? pick(['num', 'num', 'num', 'code', 'code', 'shape']) : level === 2 ? (Math.random() < 0.25 ? 'story' : 'num') : pick(['shape', 'code', 'code', 'code']);

    if (type === 'num') {
      const d = pick(level <= 1 ? [2, 3, 4, 5, 10, 20, 25, 50, 100] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150]);
      const k = down ? -d : d, s = patStart(k, 7, level), terms = patTerms(s, k, 7);
      const rule = patRule(s, k), explain = `${rule}<br>${terms.join(', ')}`;
      if (level <= 1) {
        const up = k > 0, more = up ? 'more' : 'less';
        const steps = [
          {
            text: `<b>Is this pattern increasing or decreasing?</b><br>Compare the numbers.${choiceBtns(['⬆ Increasing: the numbers get bigger', '⬇ Decreasing: the numbers get smaller'])}`,
            blanks: [], choice: up ? 0 : 1, voice: ['line/pat-updown'], speak: 'Is this pattern increasing or decreasing?',
            hint: `Compare the first two numbers: ${terms[0]} and ${terms[1]}. Is ${terms[1]} more or less than ${terms[0]}?`,
            reveal: `${terms[1]} is ${more} than ${terms[0]}. Each number is ${more} than the number before it, so this is ${up ? 'an increasing' : 'a decreasing'} pattern.`,
          },
          {
            text: `<b>Find the jump.</b><br>Each number is ${bx('d')} ${more} than the number before it.`, blanks: [{ id: 'd', ans: d }],
            voice: [up ? 'line/pat-more' : 'line/pat-less'], speak: `Each number is how much ${more} than the number before it?`,
            hint: `Count ${up ? 'on' : 'back'} from ${terms[0]} to ${terms[1]} on the number line. Try counting by tens first, then by ones.`,
            reveal: `${terms[0]} ${opSign(k)} ${d} = ${terms[1]}. Each number is ${d} ${more} than the number before it.`,
          },
          {
            text: `Pattern rule: Start at ${bx('rs')}, and ${opWord(k)} ${bx('rd')} each time.`, blanks: [{ id: 'rs', ans: s }, { id: 'rd', ans: d }],
            voice: ['line/pat-rule'], speak: 'Write the pattern rule.',
            hint: `The pattern starts with the first number: ${terms[0]}. You found the jump in the last step.`, reveal: rule,
          },
          {
            text: `Continue the pattern. ${up ? 'Add' : 'Subtract'} ${d} each time.`, blanks: [4, 5, 6].map((i) => ({ id: `n${i}`, ans: terms[i] })),
            voice: ['line/pat-next'], speak: 'What numbers come next?',
            hint: `${up ? `Add ${d} to` : `Subtract ${d} from`} the last number: ${terms[3]} ${opSign(k)} ${d}. Then do it again.`, reveal: terms.slice(4).join(', '),
          },
        ];
        return {
          kind: 'steps', guided: true, steps, pat: { s, d: k }, prompt: pick(up ? PAT_UP : PAT_DOWN),
          board: (st) => `${seqBoard(terms, k, [0, 1, 2, 3], { hideJump: st < 2 })}${patLine(terms, k, [0, 1, 2, 3], st < 2)}`, explain,
        };
      }
      // On her own: missing numbers at the end, in the middle, or at the start (work backwards).
      const where = pick(['end', 'middle', 'start', 'mixed']);
      const hidden = where === 'end' ? [4, 5, 6] : where === 'start' ? [0, 1, 2] : where === 'middle' ? shuffle([1, 2, 3, 4, 5]).slice(0, 2)
        : shuffle([1, 2, 3, 4, 5, 6]).slice(0, rand(2, 4));
      hidden.sort((x, y) => x - y);
      const askRule = where !== 'start' && Math.random() < 0.5;
      const shown = [0, 1, 2, 3, 4, 5, 6].filter((i) => !hidden.includes(i)), withLine = Math.random() < 0.5;
      return {
        kind: 'steps', guided: false, pat: { s, d: k }, prompt: where === 'start' ? 'What are the missing numbers? Hint: work backwards!' : 'Fill in the blanks to complete the number pattern.',
        steps: [{
          text: askRule ? `Pattern rule: Start at ${s}, and ${opWord(k)} ${bx('rd')} each time.` : 'Fill in the missing numbers.',
          blanks: [...hidden.map((i) => ({ id: `n${i}`, ans: terms[i] })), ...(askRule ? [{ id: 'rd', ans: d }] : [])],
          voice: ['line/pat-missing'], speak: 'What are the missing numbers in the pattern?',
        }],
        board: () => `${seqBoard(terms, k, shown, { hideJump: true })}${withLine ? patLine(terms, k, shown, true) : ''}`,
        explain: `${explain}${where === 'start' ? `<br>To go backwards in a pattern that ${k > 0 ? 'adds' : 'subtracts'} ${d}, ${k > 0 ? 'subtract' : 'add'} ${d}.` : ''}`,
      };
    }

    if (type === 'story') {
      const d = pick([2, 5, 10, 20, 25, 50, 100]), n = rand(3, 6);
      let s; do { s = pick([rand(n * d, n * d + 90), rand(2, 9) * 100 + pick([0, 20, 50, 70])]); } while (s - n * d < 0 || s > 999);
      const terms = patTerms(s, -d, n + 1), story = pick(PAT_STORIES)(s, d, n);
      return {
        kind: 'steps', guided: false, pat: { s, d: -d, ans: terms[n] }, prompt: 'Continue the subtraction pattern. Use it to solve the problem.',
        steps: [{
          text: `<p class="story">${story.text}</p>${seqBoard(terms, -d, [0, 1, 2], { hideJump: true })}<div class="story-ans">Answer: ${bx('ans')} ${story.unit}</div>`,
          blanks: [...terms.slice(3).map((t, i) => ({ id: `n${i + 3}`, ans: t })), { id: 'ans', ans: terms[n] }],
          voice: ['line/pat-story'], speak: story.text,
        }],
        board: () => '',
        explain: `${patRule(s, -d)}<br>${terms.join(', ')}<br>After ${n}, there are <b>${terms[n]}</b> ${story.unit} left.`,
      };
    }

    if (type === 'shape') {
      const start = rand(1, level <= 1 ? 5 : 7), d = rand(1, level <= 1 ? 3 : 5), emoji = pick(PAT_EMOJI);
      const rule = patRule(start, d);
      const counts = [1, 2, 3, 4, 5].map((n) => start + (n - 1) * d);
      const explain = `${rule}<br>Figures 1 to 5: ${counts.join(', ')}.`;
      if (level <= 1) {
        const steps = [
          { text: `How many ${emoji} are in Figure 1? ${bx('c1')}`, blanks: [{ id: 'c1', ans: start }], voice: ['line/pat-count1'], speak: 'How many are in Figure 1?', hint: 'Touch each one as you count it.', reveal: `Figure 1 has ${start}.` },
          { text: `How many ${emoji} are in Figure 2? ${bx('c2')}`, blanks: [{ id: 'c2', ans: start + d }], voice: ['line/pat-count2'], speak: 'How many are in Figure 2?', hint: 'Count the ones from Figure 1, then count on the new ones.', reveal: `Figure 2 has ${start + d}.` },
          { text: `How many ${emoji} are added each time? ${start} + ${bx('dd')} = ${start + d}`, blanks: [{ id: 'dd', ans: d }], voice: ['line/pat-added'], speak: 'How many are added each time?', hint: `Look at the coloured ones that are new in each figure. Or count on from ${start} to ${start + d}.`, reveal: `${d} are added each time.` },
          { text: `Pattern rule: Start at ${bx('rs')}, and add ${bx('rd')} each time.`, blanks: [{ id: 'rs', ans: start }, { id: 'rd', ans: d }], voice: ['line/pat-rule'], speak: 'Write the pattern rule.', hint: 'Start with the number in Figure 1. Add the number you found in the last step.', reveal: rule },
          { text: 'Use the pattern rule to complete the table.', blanks: [{ id: 'f4', ans: counts[3] }, { id: 'f5', ans: counts[4] }], voice: ['line/pat-table'], speak: 'Use the pattern rule to complete the table.', hint: `Figure 3 has ${counts[2]}. Add ${d} to get Figure 4, then add ${d} again.`, reveal: `Figure 4 has ${counts[3]} and Figure 5 has ${counts[4]}.` },
        ];
        return {
          kind: 'steps', guided: true, steps, pat: { s: start, d }, prompt: 'Build the window display! Each figure grows by the same amount.',
          board: (st) => `${figuresBoard(start, d, emoji, 3, true)}${st >= 4 ? figTable(start, d, emoji, [4, 5]) : ''}`, explain,
        };
      }
      return {
        kind: 'steps', guided: false, pat: { s: start, d }, prompt: 'Find the pattern rule. Then complete the table.',
        steps: [{
          text: `Pattern rule: Start at ${bx('rs')}, and add ${bx('rd')} each time.`,
          blanks: [{ id: 'rs', ans: start }, { id: 'rd', ans: d }, { id: 'f4', ans: counts[3] }, { id: 'f5', ans: counts[4] }],
          voice: ['line/pat-table'], speak: 'Find the pattern rule. Then complete the table.',
        }],
        board: () => `${figuresBoard(start, d, emoji, 3, false)}${figTable(start, d, emoji, [4, 5])}`, explain,
      };
    }

    // Robot cashier code: SET, then REPEAT (ADD or SUBTRACT, OUTPUT).
    const r = pick([3, 4, 4, 5, 5, 6]);
    const d = pick((level <= 1 ? [2, 5, 10, 20, 25, 50, 100] : [2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 200]).filter((x) => x * r <= 800));
    const k = down ? -d : d, job = pick(CODE_JOBS);
    let s;
    if (k > 0) { do { s = pick([0, 50, 100, 150, 200, 250, 300, 450, 500, 600, 750, rand(1, 60) * 5, rand(1, 99)]); } while (s + d * r > 999); }
    else { do { s = pick([1000, 900, 800, 750, 699, 600, 500, 450, 300, rand(d * r, 999)]); } while (s - d * r < 0); }
    const outs = Array.from({ length: r }, (_, i) => s + (i + 1) * k);
    const pattern = [s, ...outs];
    const verb = k > 0 ? 'ADD' : 'SUBTRACT', added = k > 0 ? 'added' : 'subtracted';
    const explain = `SET starts the Value at ${s}. Each time through the loop, ${verb} ${d}, then OUTPUT the Value. The loop repeats ${r} times.<br>The pattern is ${pattern.join(', ')}.`;
    if (level <= 1) {
      const steps = [
        { text: `The starting number in the pattern is ${bx('cs1')}.`, blanks: [{ id: 'cs1', ans: s }], voice: ['line/code-set'], speak: 'What is the starting number?', hint: 'The SET block tells you the starting number.', reveal: `SET Value to ${s}, so the pattern starts at ${s}.` },
        { text: `The number ${added} each time is ${bx('cd1')}.`, blanks: [{ id: 'cd1', ans: d }], voice: [k > 0 ? 'line/code-add' : 'line/code-sub'], speak: `What number is ${added} each time?`, hint: `The ${verb} block inside the loop tells you the number.`, reveal: `${verb} ${d} ${k > 0 ? 'to' : 'from'} Value, so ${d} is ${added} each time.` },
        { text: `The first output in the pattern is ${s} ${opSign(k)} ${d} = ${bx('o0x')}.`, blanks: [{ id: 'o0x', ans: outs[0] }], voice: ['line/code-first'], speak: 'What is the first output?', hint: `Start with ${s}, then ${opWord(k)} ${d}.`, reveal: `${s} ${opSign(k)} ${d} = ${outs[0]}.` },
        { text: `Repeat the loop ${bx('rr')} times.`, blanks: [{ id: 'rr', ans: r }], voice: ['line/code-repeat'], speak: 'How many times does the loop repeat?', hint: 'Look at the number in the REPEAT box.', reveal: `REPEAT ${r}, so the loop runs ${r} times and makes ${r} outputs.` },
        { text: `Loop back and ${opWord(k)} ${d} again. What are the other outputs?`, blanks: outs.slice(1).map((o, i) => ({ id: `o${i + 1}`, ans: o })), voice: ['line/code-outputs'], speak: 'Follow the code. What are the outputs?', hint: `Each output is ${d} ${k > 0 ? 'more' : 'less'} than the one before.`, reveal: outs.slice(1).join(', ') },
      ];
      return {
        kind: 'steps', guided: true, steps, pat: { s, d: k, r }, prompt: `🤖 The robot cashier follows this code to ${job}.`,
        board: (st) => codeBoard(s, k, r, { shownOuts: st >= 3 ? [0] : [], outputs: st >= 2 }), explain,
      };
    }
    const form = pick(['run', 'make', 'missing', 'change']);
    if (form === 'make') {
      return {
        kind: 'steps', guided: false, pat: { s, d: k, r }, prompt: `🤖 Write code for the pattern rule: Start at ${s}, and ${opWord(k)} ${d} each time.`,
        steps: [{ text: 'What is each missing number in the code?', blanks: [{ id: 'cs', ans: s }, { id: 'cd', ans: d }], voice: ['line/code-make'], speak: 'Fill in the code to make this pattern.' }],
        board: () => codeBoard(s, k, r, { askSet: true, askAdd: true, outputs: false }), explain,
      };
    }
    if (form === 'change') {
      // "To make a pattern that starts with 600 and decreases by 50 each time, set the starting value to __."
      const newStart = Math.random() < 0.5;
      let s2 = s, d2 = d;
      if (newStart) { do { s2 = k > 0 ? rand(0, 999 - d * r) : rand(d * r, 1000); } while (s2 === s); }
      else { const opts = [2, 5, 10, 20, 25, 50, 100].filter((x) => x !== d && (k > 0 ? s + x * r <= 999 : s - x * r >= 0)); d2 = opts.length ? pick(opts) : d; }
      const id = newStart ? 'cn' : 'dn', ans = newStart ? s2 : d2;
      return {
        kind: 'steps', guided: false, pat: { s: s2, d: k > 0 ? d2 : -d2, r }, prompt: '🤖 Change the code to make a new pattern.',
        steps: [{
          text: `To make a pattern that starts with ${s2} and ${k > 0 ? 'increases' : 'decreases'} by ${d2} each time, ${newStart ? 'set the starting value to' : `change the number being ${added} to`} ${bx(id)}.`,
          blanks: [{ id, ans }], voice: ['line/code-change'], speak: 'How should you change the code?',
        }],
        board: () => codeBoard(s, k, r, { outputs: false }),
        explain: `${newStart ? `The SET block sets the starting value, so SET Value to <b>${s2}</b>.` : `The ${verb} block sets the jump, so ${verb} <b>${d2}</b>.`}<br>Pattern rule: Start at ${s2}, and ${opWord(k)} ${d2} each time.`,
      };
    }
    if (form === 'missing') {
      const hidden = shuffle(outs.map((_, i) => i + 1)).slice(0, rand(2, 3));
      return {
        kind: 'steps', guided: false, pat: { s, d: k, r }, prompt: `🤖 The robot uses this code to ${job}. What are the missing numbers in the pattern?`,
        steps: [{ text: 'Fill in the missing numbers.', blanks: hidden.sort((x, y) => x - y).map((i) => ({ id: `n${i}`, ans: pattern[i] })), voice: ['line/pat-missing'], speak: 'What are the missing numbers in the pattern?' }],
        board: () => `${codeBoard(s, k, r, { outputs: false })}${seqBoard(pattern, k, pattern.map((_, i) => i).filter((i) => !hidden.includes(i)), { hideJump: true })}`, explain,
      };
    }
    return {
      kind: 'steps', guided: false, pat: { s, d: k, r }, prompt: `🤖 The robot uses this code to ${job}. What are the outputs?`,
      steps: [{ text: 'Write every output.', blanks: outs.map((o, i) => ({ id: `o${i}`, ans: o })), voice: ['line/code-outputs'], speak: 'Follow the code. What are the outputs?' }],
      board: () => codeBoard(s, k, r, {}), explain,
    };
  }

  // ----- Gift Card Desk: subtraction up to 1000 (Chapter 3) -----
  // The book's method: subtract the ones, then the tens, then the hundreds. "You cannot take
  // away 8 ones from 2 ones. So, regroup the tens and ones": 4 tens 2 ones = 3 tens 12 ones.
  // Written work: cross out the digit that gives 1 and write the new number above it; put a
  // small 1 in front of the digit that gets 10 (²4̸ ¹2). Then "Check!" by adding.

  function subCols(a, b) {
    const A = digitsOf(a), B = digitsOf(b), top = { ...A }, trades = [];
    const trade = (from, to) => { top[from]--; top[to] += 10; trades.push([from, to]); };
    const ro = A.o < B.o, zero = ro && A.t === 0;
    if (ro) { if (zero) trade('h', 't'); trade('t', 'o'); }
    const afterOnes = { ...top };
    const rt = top.t < B.t;
    if (rt) trade('h', 't');
    return { A, B, top, afterOnes, trades, ro, rt, zero, d: { h: top.h - B.h, t: top.t - B.t, o: top.o - B.o } };
  }

  // How the regrouping is written on the problem. Per place: x = the digit is crossed out,
  // one = small 1 in front of the digit, above = { v, one, x } written above it.
  const newMarks = () => ({ h: {}, t: {}, o: {} });
  function markTrade(m, from, to, newFrom) {
    const f = m[from];
    f.x = true; f.above = { v: newFrom }; // a place only ever gives once
    const t = m[to];
    if (t.above && !t.above.x) t.above.one = true; else t.one = true;
  }
  function finalMarks(a, b) {
    const c = subCols(a, b), m = newMarks(), cur = { ...c.A };
    for (const [from, to] of c.trades) { cur[from]--; cur[to] += 10; markTrade(m, from, to, cur[from]); }
    return m;
  }

  // kind: none | ones | tens | both | zero (a 0 in the tens, so regroup across it). bLen: digits in b.
  function genSub(kind, bLen) {
    for (let i = 0; i < 5000; i++) {
      const a = kind === 'zero' ? rand(2, 9) * 100 + (Math.random() < 0.3 ? 0 : rand(1, 8)) : rand(200, 999);
      const b = bLen === 2 ? rand(11, 99) : rand(101, 899);
      if (a - b < 10) continue;
      const c = subCols(a, b);
      const got = c.zero ? 'zero' : c.ro && c.rt ? 'both' : c.ro ? 'ones' : c.rt ? 'tens' : 'none';
      if (got === kind) return { a, b, s: a - b, c };
    }
    return { a: 432, b: 178, s: 254, c: subCols(432, 178) };
  }

  const cannot = (need, have, p) => `You cannot take away ${unit(need, p)} from ${unit(have, p)}.`;
  const regroupName = (from, to) => `the ${PLACE[from].name} and ${PLACE[to].name}`;

  function workedSub(a, b) {
    const c = subCols(a, b), { A, B, top, afterOnes, d } = c, L = [];
    if (c.zero) {
      L.push(`<b>Subtract the ones.</b> ${cannot(B.o, A.o, 'o')} There are 0 tens, so first regroup the hundreds and tens: ${unit(A.h, 'h')} 0 tens = ${unit(A.h - 1, 'h')} 10 tens. Then regroup the tens and ones: 10 tens ${unit(A.o, 'o')} = 9 tens ${unit(afterOnes.o, 'o')}. ${unit(afterOnes.o, 'o')} − ${unit(B.o, 'o')} = ${unit(d.o, 'o')}.`);
    } else if (c.ro) {
      L.push(`<b>Subtract the ones.</b> ${cannot(B.o, A.o, 'o')} So, regroup the tens and ones: ${unit(A.t, 't')} ${unit(A.o, 'o')} = ${unit(afterOnes.t, 't')} ${unit(afterOnes.o, 'o')}. ${unit(afterOnes.o, 'o')} − ${unit(B.o, 'o')} = ${unit(d.o, 'o')}.`);
    } else L.push(`<b>Subtract the ones.</b> ${unit(A.o, 'o')} − ${unit(B.o, 'o')} = ${unit(d.o, 'o')}.`);
    if (c.rt) {
      L.push(`<b>Subtract the tens.</b> ${cannot(B.t, afterOnes.t, 't')} So, regroup the hundreds and tens: ${unit(afterOnes.h, 'h')} ${unit(afterOnes.t, 't')} = ${unit(top.h, 'h')} ${unit(top.t, 't')}. ${unit(top.t, 't')} − ${unit(B.t, 't')} = ${unit(d.t, 't')}.`);
    } else L.push(`<b>Subtract the tens.</b> ${unit(top.t, 't')} − ${unit(B.t, 't')} = ${unit(d.t, 't')}.`);
    L.push(`<b>Subtract the hundreds.</b> ${unit(top.h, 'h')} − ${unit(B.h, 'h')} = ${unit(d.h, 'h')}.`);
    L.push(`So, ${a} − ${b} = <b>${a - b}</b>.`);
    L.push(`<b>Check!</b> ${a - b} + ${b} = ${a}. The answer is correct.`);
    return `${subGrid(a, b, { marks: finalMarks(a, b), fill: ['h', 't', 'o'] })}<ol class="worked">${L.map((l) => `<li>${l}</li>`).join('')}</ol>`;
  }

  // Column subtraction. opts.marks: regrouping written so far (guided); opts.fill: answer places
  // shown; opts.hl: the column being worked on; opts.input: answer and regroup rows are boxes;
  // opts.hide: { a: [places], b: [places] } become boxes.
  function subGrid(a, b, opts = {}) {
    const { A, B, d } = subCols(a, b), places = ['h', 't', 'o'], marks = opts.marks || newMarks(), hide = opts.hide || {};
    const lenB = String(b).length, hl = (p) => (opts.hl === p ? 'g-hl' : '');
    const one = (on) => (on ? '<sup class="g-one">1</sup>' : '');
    const above = (p) => {
      if (opts.input) return `<span class="g-cell g-carry">${bx(`r${p}`, 'carry')}</span>`;
      const ab = marks[p].above;
      return `<span class="g-cell g-carry">${ab ? `<span class="${ab.x ? 'g-x' : ''}">${one(ab.one)}${ab.v}</span>` : ''}</span>`;
    };
    const topCell = (p) => ((hide.a || []).includes(p) ? `<span class="g-cell ${hl(p)}">${bx(`a${p}`, 'g')}</span>`
      : `<span class="g-cell ${hl(p)}"><span class="${marks[p].x ? 'g-x' : ''}">${one(marks[p].one)}${A[p]}</span></span>`);
    const botCell = (p) => {
      if ((hide.b || []).includes(p)) return `<span class="g-cell ${hl(p)}">${bx(`b${p}`, 'g')}</span>`;
      const show = p === 'o' || (p === 't' && lenB >= 2) || (p === 'h' && lenB >= 3);
      return `<span class="g-cell ${hl(p)}">${show ? B[p] : ''}</span>`;
    };
    const ansCell = (p) => {
      if (opts.input) return `<span class="g-cell">${bx(`s${p}`, 'g')}</span>`;
      const shown = (opts.fill || []).includes(p) && !(p === 'h' && d.h === 0); // no leading zero
      return `<span class="g-cell g-ans ${hl(p)}">${shown ? d[p] : ''}</span>`;
    };
    return `<div class="add-grid sub-grid" aria-label="${a} minus ${b}">
      <span class="g-cell"></span>${places.map((p) => `<span class="g-cell g-head pv-${p}">${PLACE[p].name}</span>`).join('')}
      <span class="g-cell"></span>${places.map(above).join('')}
      <span class="g-cell"></span>${places.map(topCell).join('')}
      <span class="g-cell g-sign">−</span>${places.map(botCell).join('')}
      <span class="g-line"></span>
      <span class="g-cell"></span>${places.map(ansCell).join('')}
    </div>`;
  }

  // The money she starts with, in a place-value chart (the book's base 10 blocks). Taken-away
  // money gets an ✗; when tapping is on, $100s and $10s can be tapped to regroup them.
  function subMat(counts, taken, tapping, label) {
    const cell = (p) => {
      const keep = counts[p] - (taken[p] || 0);
      const bills = Array.from({ length: counts[p] }, (_, i) => {
        const html = billHTML(p, `sm ${i >= keep ? 'gone' : ''}`);
        return tapping && p !== 'o' ? `<button class="tap-bill" data-p="${p}" aria-label="Regroup a ${PLACE[p].bill}">${html}</button>` : html;
      }).join('');
      return `<div class="am-cell pv-${p}">${bills}</div>`;
    };
    return `<div class="add-mat sub-mat ${tapping ? 'tapping' : ''}">
      <div></div>${['h', 't', 'o'].map((p) => `<div class="pv-head am-head pv-${p}">${PLACE[p].name}</div>`).join('')}
      <div class="am-label">${label}</div>${['h', 't', 'o'].map(cell).join('')}
    </div>`;
  }

  // Where the subtraction happens: a gift card, a sale tag or a wallet.
  const SUB_PLACES = [
    { start: '🎁 Gift card', minus: (it) => `${it.e} ${it.name}`, left: 'Left on card', learn: 'How much is left on the gift card?' },
    { start: (it) => `🏷️ ${it.name} was`, minus: () => 'Sale: take off', left: 'Sale price', learn: 'What is the sale price?' },
    { start: '👛 In my wallet', minus: (it) => `Spent on ${it.e} ${it.name}`, left: 'Money left', learn: 'How much money is left?' },
    { start: '🎟️ Arcade card', minus: (it) => `${it.e} ${it.name} prize`, left: 'Left on card', learn: 'How much is left on the arcade card?' },
  ];
  const subTicket = (a, b, ctx, it) => {
    const val = (x) => (typeof x === 'function' ? x(it) : x);
    return `<div class="receipt sub-ticket">
      <div class="r-line"><span>${val(ctx.start)}</span><b>${money(a)}</b></div>
      <div class="r-line"><span>${val(ctx.minus)}</span><b>− ${money(b)}</b></div>
      <div class="r-line r-total"><span>${ctx.left}</span><b>?</b></div></div>`;
  };

  const kid = () => pick(['Mia', 'Ava', 'Hannah', 'Nia', 'Zoe', 'Lily', 'Emma', 'Ruby']);
  const SUB_STORIES = [
    (a, b) => ({ text: `${kid()} has a $${a} gift card. She spends $${b} on a new bike. How much is left on her card?`, why: 'She spent some, so subtract to find how much is left.' }),
    (a, b) => ({ text: `The toy store had ${a} toys. It sold ${b} of them. How many toys are left?`, why: 'Some were sold, so subtract to find how many are left.' }),
    (a, b) => ({ text: `A guitar costs $${a}. Today it is $${b} off. What is the sale price?`, why: '“Off” means take away, so subtract.' }),
    (a, b) => ({ text: `The bakery made ${a} rolls in the morning. ${b} rolls are sold during the day. How many rolls are left?`, why: 'Some were sold, so subtract.' }),
    (a, b) => ({ text: `${a} people visit the food court. ${b} are adults. How many are children?`, why: 'You know all the people and the adults. Subtract to find the children.' }),
    (a, b) => ({ text: `The mall parking lot has ${a} spots. ${b} spots are in the garage. The rest are outside. How many spots are outside?`, why: 'Take the garage spots away from all the spots: subtract.' }),
    (a, b) => ({ text: `The bookstore has ${a} books. ${b} books are new. How many books are not new?`, why: 'Take the new books away from all the books: subtract.' }),
    (a, b) => ({ text: `${kid()} wants to collect ${a} stickers. She has ${b} stickers. How many more stickers does she need?`, why: '“How many more does she need” means find the difference: subtract.' }),
    (a, b) => ({ text: `Movie Theatre A has ${b} seats. Movie Theatre B has ${a} seats. How many more seats does Theatre B have than Theatre A?`, why: '“How many more” means compare: subtract the smaller number from the bigger one.' }),
    (a, b) => ({ text: `The shoe store has ${a} pairs of sneakers. The boot store has ${b} fewer pairs than the shoe store. How many pairs does the boot store have?`, why: 'The boot store has <b>fewer</b>, so subtract.' }),
    (a, b) => ({ text: `The flower shop has ${a} yellow tulips. It has ${b} fewer orange tulips. How many orange tulips are there?`, why: '<b>Fewer</b> orange tulips means subtract.' }),
    (a, b) => ({ text: `The craft store used ${a} beads to make keychains and ${b} beads to make bracelets. How many more beads were used for the keychains?`, why: '“How many more” means compare: subtract.' }),
    (a, b) => ({ text: `A tablet costs $${a}. ${pick(['Leo', 'Sam', 'Ethan', 'Malik'])} has saved $${b}. How much more money does he need?`, why: '“How much more does he need” means find the difference: subtract.' }),
    (a, b) => ({ text: `The party store had ${a} balloons. ${b} balloons floated away! How many balloons are left?`, why: 'Some floated away, so subtract.' }),
    (a, b) => ({ text: `${pick(['Leo', 'Max', 'Finn', 'Kai'])} has ${a} arcade tickets. He trades ${b} tickets for a prize. How many tickets does he have left?`, why: 'He used some tickets, so subtract.' }),
    (a, b) => ({ text: `The movie theatre has ${a} seats. ${b} people bought tickets. How many seats are still empty?`, why: 'Take the full seats away from all the seats: subtract.' }),
    (a, b) => ({ text: `A scooter costs $${a}. A skateboard costs $${b}. How much more does the scooter cost?`, why: '“How much more” means find the difference: subtract.' }),
    (a, b) => ({ text: `The pet store had ${a} fish. ${b} fish went to new homes. How many fish are still at the store?`, why: 'Some fish left, so subtract.' }),
  ];

  const choiceBtns = (labels) => `<span class="step-choices">${labels.map((l, i) => `<button class="btn step-choice" data-c="${i}">${l}</button>`).join('')}</span>`;

  // Level 1: the book's method one step at a time, with the money chart.
  function subLesson(a, b, ctx, it) {
    const c = subCols(a, b), { A, B, d } = c, s = a - b, steps = [];
    const st = { counts: { ...A }, taken: { h: 0, t: 0, o: 0 }, marks: newMarks(), fill: [] };
    const push = (x) => { x.before = JSON.parse(JSON.stringify(st)); steps.push(x); };
    const coins = { h: '$100 bills', t: '$10 bills', o: '$1 coins' };
    const asked = {};

    const ask = (p) => {
      const have = st.counts[p], need = B[p];
      if (!need) return;
      asked[p] = true;
      push({
        col: p, text: `<b>Subtract the ${PLACE[p].name}.</b><br>Can you take away ${unit(need, p)} from ${unit(have, p)}?${choiceBtns(['✔ Yes, subtract', '✖ No, regroup'])}`,
        blanks: [], choice: have >= need ? 0 : 1, voice: [`line/sub-enough-${p === 'o' ? 'ones' : 'tens'}`],
        speak: `Subtract the ${PLACE[p].name}. Can you take away ${need} ${PLACE[p].name} from ${have} ${PLACE[p].name}?`,
        hint: `Look at the ${coins[p]} on the chart. There ${have === 1 ? 'is' : 'are'} ${have}. Can you take ${need} away from ${have}?`,
        reveal: have >= need ? `You can take away ${unit(need, p)} from ${unit(have, p)}. No need to regroup!`
          : `${cannot(need, have, p)} So, regroup ${regroupName(p === 'o' ? 't' : 'h', p)}.`,
      });
    };
    const regroup = (from, to, first) => {
      const oldFrom = st.counts[from], oldTo = st.counts[to];
      push({
        col: to,
        text: first
          ? `<b>Regroup the hundreds and tens in ${a}.</b> There are 0 tens, so start with the hundreds! Tap a <b>$100 bill</b> to regroup it as 10 tens.`
          : `<b>Regroup ${regroupName(from, to)} in ${a}.</b> Tap a <b>${PLACE[from].bill}</b> to regroup it as 10 ${PLACE[to].name}.`,
        blanks: [], tap: from, voice: [first ? 'line/sub-trade-zero' : from === 't' ? 'line/sub-trade-ten' : 'line/sub-trade-hundred'],
        speak: `Regroup ${regroupName(from, to)}. Tap a ${PLACE[from].bill} to regroup it as ten ${PLACE[to].name}.`,
        hint: `You need more ${PLACE[to].name}. Which bill is worth 10 ${coins[to]}? Tap one on the chart.`,
        reveal: `Regroup 1 ${PLACE[from].one} as 10 ${PLACE[to].name}: tap a ${PLACE[from].bill}.`,
      });
      st.counts[from]--; st.counts[to] += 10;
      const id1 = `n${from}${steps.length}`, id2 = `n${to}${steps.length}`;
      push({
        col: to,
        text: `${unit(oldFrom, from)} ${unit(oldTo, to)}<br>= ${bx(id1)} ${PLACE[from].name} ${bx(id2)} ${PLACE[to].name}`,
        blanks: [{ id: id1, ans: st.counts[from] }, { id: id2, ans: st.counts[to] }],
        voice: ['line/sub-now'], speak: 'Regroup. What are the missing numbers?',
        hint: `You regrouped 1 ${PLACE[from].one} as 10 ${PLACE[to].name}. So there is 1 ${PLACE[from].one} less, and 10 more ${PLACE[to].name}. Count the chart!`,
        reveal: `${unit(oldFrom, from)} ${unit(oldTo, to)} = ${unit(st.counts[from], from)} ${unit(st.counts[to], to)}. Cross out the ${oldFrom} and write ${st.counts[from]} above it. Write a small 1 in front of the ${oldTo} to make ${st.counts[to]}.`,
      });
      markTrade(st.marks, from, to, st.counts[from]);
    };
    const take = (p) => {
      const have = st.counts[p], need = B[p];
      push({
        col: p, text: `<b>${asked[p] ? 'Subtract.' : `Subtract the ${PLACE[p].name}.`}</b><br>${unit(have, p)} − ${unit(need, p)} = ${bx(`d${p}`)} ${PLACE[p].name}`,
        blanks: [{ id: `d${p}`, ans: d[p] }], voice: [`line/sub-${PLACE[p].name}`], speak: `Subtract the ${PLACE[p].name}.`,
        hint: need === 0 ? `Taking away 0 ${PLACE[p].name} leaves the same number of ${PLACE[p].name}!`
          : `Start at ${have} and count back ${need}. Or cross out ${need} of the ${coins[p]} on the chart and count the rest.`,
        reveal: `${unit(have, p)} − ${unit(need, p)} = ${unit(d[p], p)}.`,
      });
      st.taken[p] = need; st.fill.push(p);
    };

    ask('o');
    if (c.ro) { if (c.zero) regroup('h', 't', true); regroup('t', 'o'); }
    take('o');
    ask('t');
    if (c.rt) regroup('h', 't');
    take('t');
    take('h');
    push({
      text: `So, ${a} − ${b} = ${bx('tot')}.`, blanks: [{ id: 'tot', ans: s }], voice: ['line/sub-total'], speak: 'Now write the answer.',
      hint: `Read the answer row from left to right: hundreds, tens, then ones.${d.h === 0 ? ' There are 0 hundreds, so the answer has only 2 digits.' : ''}`,
      reveal: `${a} − ${b} = ${s}.`,
    });
    push({
      text: `<b>Check!</b> If ${a} − ${b} = ${s}, then ${s} + ${b} should equal ${a}.<br>${s} + ${b} = ${bx('chk')}`,
      blanks: [{ id: 'chk', ans: a }], voice: ['line/sub-check'], speak: 'Check! Add to check your answer.',
      hint: 'Add the ones, then the tens, then the hundreds. Remember to regroup when you add!',
      reveal: `${s} + ${b} = ${a}. The answer is correct!`,
    });
    return {
      kind: 'steps', guided: true, steps, nums: { a, b, s },
      prompt: `${ctx.learn} Subtract one step at a time.`,
      board: (i) => {
        const x = steps[Math.min(i, steps.length - 1)];
        return `${subTicket(a, b, ctx, it)}${subGrid(a, b, { marks: x.before.marks, fill: x.before.fill, hl: x.col })}${subMat(x.before.counts, x.before.taken, !!x.tap && i < steps.length, a)}`;
      },
      explain: workedSub(a, b),
    };
  }

  // Answers with the usual mistakes: forgetting to cross out after regrouping, or taking the
  // smaller digit from the bigger one in every column.
  function subMistakes(a, b) {
    const A = digitsOf(a), B = digitsOf(b), c = subCols(a, b), out = new Set();
    if (c.ro || c.rt) {
      const o = c.ro ? A.o + 10 - B.o : A.o - B.o, t = (c.rt ? A.t + 10 : A.t) - B.t, h = A.h - B.h;
      if (t >= 0 && t < 10 && h >= 0) out.add(h * 100 + t * 10 + o);
      out.add(Math.abs(A.h - B.h) * 100 + Math.abs(A.t - B.t) * 10 + Math.abs(A.o - B.o));
    }
    out.add(a - b + pick([10, -10, 100]));
    return [...out].filter((v) => v > 0 && v !== a - b);
  }

  function subtractQuestion(level) {
    const it = items(1).map(({ emoji, name }) => ({ e: emoji, name }))[0], ctx = pick(SUB_PLACES);

    if (level <= 1) {
      // Lessons 2-4: regroup tens and ones, hundreds and tens, or both. (Zeros are Lesson 5.)
      const { a, b } = genSub(pick(['none', 'ones', 'ones', 'tens', 'tens', 'both', 'both', 'both']), pick([2, 3, 3]));
      return subLesson(a, b, ctx, it);
    }

    const r = Math.random();
    const form = level === 2 ? (r < 0.25 ? 'regroup' : 'own')
      : level === 3 ? (r < 0.3 ? 'story' : r < 0.45 ? 'tf' : r < 0.55 ? 'regroup' : 'own')
        : (r < 0.25 ? 'missing' : r < 0.45 ? 'story' : r < 0.6 ? 'tf' : 'own');
    const kindFor = () => (level <= 2 ? pick(['none', 'ones', 'ones', 'tens', 'tens']) : level === 3 ? pick(['ones', 'tens', 'both', 'both', 'both'])
      : pick(['both', 'both', 'zero', 'zero', 'zero']));

    // "Regroup the tens and ones. What are the missing numbers?" (Let's Practise)
    if (form === 'regroup') {
      let n, D;
      do { n = rand(110, 989); D = digitsOf(n); } while (D.t === 0);
      const H = unit(D.h, 'h'), T = unit(D.t, 't'), O = unit(D.o, 'o');
      const lines = pick([
        [`${n} = ${H} ${T} ${bx('g1')} ones`, `= ${H} ${unit(D.t - 1, 't')} ${bx('g2')} ones`, [D.o, D.o + 10]],
        [`${n} = ${bx('g1')} hundreds ${D.t + 10} tens ${O}`, null, [D.h - 1]],
        [`${n} = ${unit(D.h - 1, 'h')} ${bx('g1')} tens ${O}`, null, [D.t + 10]],
        [`${n} = ${H} ${T} ${bx('g1')} ones`, `= ${H} ${unit(D.t - 1, 't')} ${bx('g2')} ones<br>= ${unit(D.h - 1, 'h')} ${bx('g3')} tens ${bx('g4')} ones`, [D.o, D.o + 10, D.t + 9, D.o + 10]],
      ].filter(([, , ans]) => ans.every((v) => v >= 0)));
      const [l1, l2, ans] = lines;
      const blanks = ans.map((v, i) => ({ id: `g${i + 1}`, ans: v }));
      return {
        kind: 'steps', guided: false, nums: { n }, prompt: 'Regroup. What are the missing numbers? Use the money chart to help you.',
        steps: [{ text: `<div class="regroup-eq">${l1}${l2 ? `<br>${l2}` : ''}</div>`, blanks, voice: ['line/sub-now'], speak: 'Regroup. What are the missing numbers?' }],
        board: () => `${priceTag(n)}${subMat(D, {}, false, n)}`,
        explain: `Regrouping changes how the money is grouped, not how much there is.<br>${n} = ${H} ${T} ${O}<br>= ${H} ${unit(D.t - 1, 't')} ${unit(D.o + 10, 'o')}<br>= ${unit(D.h - 1, 'h')} ${unit(D.t + 10, 't')} ${O}`,
      };
    }

    // True or false? Use addition to check.
    if (form === 'tf') {
      const { a, b, s } = genSub(kindFor(), pick([2, 3, 3]));
      const wrongs = subMistakes(a, b), shown = Math.random() < 0.5 || !wrongs.length ? s : pick(wrongs);
      const [prompt, vk] = variant([
        ['True or false? Use addition to check if the answer is correct.', 'line/sub-tf'],
        ['Is the answer correct? Add to check it.', 'line/sub-tf-2'],
      ]);
      return {
        kind: 'steps', guided: false, nums: { a, b, s, shown }, prompt,
        steps: [{ text: `<div class="tf-eq">${a} − ${b} = ${shown}</div>${choiceBtns(['✔ True', '✖ False'])}`, blanks: [], choice: shown === s ? 0 : 1, voice: [vk], speak: `True or false? ${a} minus ${b} equals ${shown}.` }],
        board: () => `<div class="thinking">🤔</div>`,
        explain: `<b>Check:</b> ${shown} + ${b} = ${shown + b}. ${shown === s ? `That equals ${a}, so it is <b>true</b>. The answer is correct.` : `That is not ${a}, so it is <b>false</b>. The correct answer is ${a} − ${b} = ${s}.`}${workedSub(a, b)}`,
      };
    }

    // Thinking Cap: missing digits.
    if (form === 'missing') {
      const { a, b, s } = genSub(pick(['ones', 'tens', 'both', 'zero']), 3);
      const row = pick(['a', 'b', 'b']), hidden = shuffle(['h', 't', 'o']).slice(0, rand(1, 3));
      const D = digitsOf(row === 'a' ? a : b);
      const [prompt, vk] = variant([
        ['Thinking Cap! What are the missing digits?', 'line/sub-missing'],
        ['Thinking Cap! Some digits rubbed off the gift card. Which digits are missing?', 'line/sub-missing-2'],
        ['Thinking Cap! Find the hidden digits that make the subtraction true.', 'line/sub-missing-3'],
      ]);
      return {
        kind: 'steps', guided: false, nums: { a, b, s, row, hidden }, prompt,
        steps: [{
          text: 'Fill in the missing digits so the subtraction is correct.',
          blanks: ['o', 't', 'h'].filter((p) => hidden.includes(p)).map((p) => ({ id: `${row}${p}`, ans: D[p] })), voice: [vk], speak: prompt,
        }],
        board: () => `<div class="thinking">🧢</div>${subGrid(a, b, { hide: { [row]: hidden }, fill: ['o', 't', 'h'] })}`,
        explain: `${a} − ${b} = ${s}.${workedSub(a, b)}`,
      };
    }

    // Word problems.
    if (form === 'story') {
      const { a, b, s } = genSub(level >= 4 ? pick(['both', 'zero']) : pick(['ones', 'tens', 'both']), pick([2, 3, 3]));
      const story = pick(SUB_STORIES)(a, b);
      return {
        kind: 'steps', guided: false, nums: { a, b, s },
        prompt: '📖 Shopping story. Read it, then solve it.',
        steps: [{ text: `<p class="story">${story.text}</p><div class="story-ans">Answer: ${bx('ans')}</div>`, blanks: [{ id: 'ans', ans: s }], speak: story.text }],
        board: () => '',
        explain: `${story.why}<br>${a} − ${b} = <b>${s}</b>.${workedSub(a, b)}`,
      };
    }

    // On your own: the whole subtraction.
    const kind = kindFor();
    const { a, b, s } = genSub(kind, level <= 2 ? pick([2, 3]) : 3);
    const [prompt, vk, speak] = kind === 'zero' && Math.random() < 0.5
      ? ['Careful, there’s a zero! Subtract and write the answer.', 'line/sub-zero', 'Careful, there is a zero! Subtract, and regroup if you need to.']
      : variant([
        [`${ctx.learn} Subtract and write the answer.`, 'line/sub-own', 'How much is left? Subtract, and remember to regroup when you do not have enough to subtract.'],
        ['Subtract. Remember to regroup when you do not have enough to subtract.', 'line/sub-own-2', 'Subtract. Remember to regroup when you do not have enough to subtract.'],
        ['Write it this way, then subtract. Start with the ones!', 'line/sub-own-3', 'Work it out! Start with the ones, then the tens, then the hundreds.'],
      ]);
    const D = digitsOf(s);
    return {
      kind: 'steps', guided: false, nums: { a, b, s }, prompt,
      steps: [{
        text: 'Write each digit of the answer. You can write your regrouping in the small boxes.',
        blanks: [{ id: 'so', ans: D.o }, { id: 'st', ans: D.t }, { id: 'sh', ans: D.h, zeroOk: D.h === 0 }, { id: 'ro', ans: null, len: 2 }, { id: 'rt', ans: null, len: 2 }, { id: 'rh', ans: null, len: 1 }],
        voice: [vk], speak,
      }],
      board: () => `${subTicket(a, b, ctx, it)}${subGrid(a, b, { input: true })}`,
      explain: workedSub(a, b),
    };
  }

  // ----- Bar Model Boutique: comparing two sets (Chapter 4 Lesson 3) -----
  // One set is known; the other is "d more" or "d fewer". Read who has more, draw the two bars,
  // then add (to find the longer bar) or subtract (to find the shorter bar), and Check! with the
  // opposite operation. The tricky ones are reversed: "300 is 126 more than Store B" means subtract.
  const CMP_KIDS = ['Mia', 'Ava', 'Leo', 'Sam', 'Zoe', 'Nia', 'Ethan', 'Lily', 'Maya', 'Kai', 'Ruby', 'Finn', 'Hannah', 'Malik'];
  const capFirst = (t) => t[0].toUpperCase() + t.slice(1);
  const CMP_CONTEXTS = [
    () => {
      const [K, U] = shuffle(CMP_KIDS).slice(0, 2), unit = pick(['stickers', 'game tokens', 'beads', 'trading cards', 'arcade tickets', 'hair clips']);
      return {
        K, U, who: `Who has more ${unit}?`, known: (a) => `${K} has ${a} ${unit}.`,
        more: (d) => `${U} has ${d} more ${unit} than ${K}.`, fewer: (d) => `${U} has ${d} fewer ${unit} than ${K}.`,
        moreRev: (d) => `${K} has ${d} more ${unit} than ${U}.`, fewerRev: (d) => `${K} has ${d} fewer ${unit} than ${U}.`,
        q: `How many ${unit} does ${U} have?`, ans: (x) => `${U} has ${x} ${unit}.`,
      };
    },
    () => {
      const [k, u] = shuffle(['toy store', 'book store', 'shoe store', 'candy shop', 'pet store', 'sports store', 'gift shop', 'craft store']).slice(0, 2);
      const unit = pick(['balloons', 'gift cards', 'water bottles', 'key chains', 'posters', 'tote bags']);
      return {
        K: capFirst(k), U: capFirst(u), who: `Which store sold more ${unit}?`, known: (a) => `The ${k} sold ${a} ${unit} today.`,
        more: (d) => `The ${u} sold ${d} more ${unit} than the ${k}.`, fewer: (d) => `The ${u} sold ${d} fewer ${unit} than the ${k}.`,
        moreRev: (d) => `This is ${d} more ${unit} than the ${u} sold.`, fewerRev: (d) => `This is ${d} fewer ${unit} than the ${u} sold.`,
        q: `How many ${unit} did the ${u} sell?`, ans: (x) => `The ${u} sold ${x} ${unit}.`,
      };
    },
    () => {
      const [K, U] = pick([['Saturday', 'Sunday'], ['Friday', 'Saturday'], ['Monday', 'Tuesday'], ['Sunday', 'Monday']]);
      return {
        K, U, who: 'Which day had more shoppers?', known: (a) => `${a} shoppers visited the mall on ${K}.`,
        more: (d) => `${d} more shoppers visited on ${U} than on ${K}.`, fewer: (d) => `${d} fewer shoppers visited on ${U} than on ${K}.`,
        moreRev: (d) => `That is ${d} more shoppers than on ${U}.`, fewerRev: (d) => `That is ${d} fewer shoppers than on ${U}.`,
        q: `How many shoppers visited the mall on ${U}?`, ans: (x) => `${x} shoppers visited the mall on ${U}.`,
      };
    },
    () => {
      const [K, U] = shuffle(CMP_KIDS).slice(0, 2);
      return {
        K, U, who: 'Who scored more points?', known: (a) => `${K} scores ${a} points at the arcade.`,
        more: (d) => `${U} scores ${d} more points than ${K}.`, fewer: (d) => `${U} scores ${d} fewer points than ${K}.`,
        moreRev: (d) => `${K} scores ${d} more points than ${U}.`, fewerRev: (d) => `${K} scores ${d} fewer points than ${U}.`,
        q: `How many points does ${U} score?`, ans: (x) => `${U} scores ${x} points.`,
      };
    },
    () => {
      const [k, u] = shuffle(['chocolate', 'vanilla', 'strawberry', 'lemon']).slice(0, 2);
      return {
        K: capFirst(k), U: capFirst(u), who: 'Which kind of cupcake did the bakery make more of?', known: (a) => `The bakery made ${a} ${k} cupcakes.`,
        more: (d) => `It made ${d} more ${u} cupcakes than ${k} cupcakes.`, fewer: (d) => `It made ${d} fewer ${u} cupcakes than ${k} cupcakes.`,
        moreRev: (d) => `That is ${d} more than the number of ${u} cupcakes.`, fewerRev: (d) => `That is ${d} fewer than the number of ${u} cupcakes.`,
        q: `How many ${u} cupcakes did the bakery make?`, ans: (x) => `The bakery made ${x} ${u} cupcakes.`,
      };
    },
  ];

  // type: more | fewer (the unknown is more/fewer) or moreRev | fewerRev (the known is more/fewer).
  function cmpStory(level, type) {
    const c = pick(CMP_CONTEXTS)();
    const add = type === 'more' || type === 'fewerRev';
    let a, d;
    for (;;) {
      a = level <= 1 ? pick([rand(30, 99), rand(100, 499), rand(100, 899)]) : pick([rand(40, 99), rand(100, 899), rand(100, 899)]);
      d = pick([rand(9, 99), rand(9, 99), rand(100, 399)]);
      if (add ? a + d <= 999 && d < a + 60 : d <= a - 10) break;
    }
    const x = add ? a + d : a - d;
    const word = type.startsWith('more') ? 'more' : 'fewer';
    return { ...c, a, d, x, type, add, word, rev: type.endsWith('Rev'), uBig: add,
      text: `${c.known(a)} ${c[type](d)}`, qText: c.q };
  }

  const brace = (x1, x2, y, up) => {
    const m = (x1 + x2) / 2, s = up ? -1 : 1, h = 7;
    return `<path d="M${x1} ${y - s * h} Q${x1} ${y} ${x1 + h} ${y} H${m - h} Q${m} ${y} ${m} ${y + s * h} Q${m} ${y} ${m + h} ${y} H${x2 - h} Q${x2} ${y} ${x2} ${y - s * h}" fill="none" stroke="#3b1f4a" stroke-width="2"/>`;
  };
  // The book's bar model: the known set on top with its number above, the set to find below
  // with "?" under it, and the difference marked where the bars are different lengths.
  function barModel(st, opts = {}) {
    const W = 600, x0 = 136, maxL = W - x0 - 18, topY = 62, botY = 118, h = 34;
    let r = Math.min(st.a, st.x) / Math.max(st.a, st.x);
    r = Math.min(0.85, Math.max(0.35, r));
    const topBig = !st.uBig !== !!opts.swap;
    const topLen = topBig ? maxL : maxL * r, botLen = topBig ? maxL * r : maxL;
    const topLabel = opts.qOnKnown ? '?' : st.a, botLabel = opts.qOnKnown ? st.a : '?';
    const dLabel = opts.hideDiff ? '?' : st.d;
    const t = (x, y, s, cls = 'bm-num') => `<text x="${x}" y="${y}" text-anchor="middle" class="${cls}">${s}</text>`;
    let diff;
    if (topLen < botLen) {
      diff = `${brace(x0 + topLen, x0 + botLen, 48, true)}${t((2 * x0 + topLen + botLen) / 2, 34, dLabel)}
        <line x1="${x0 + botLen}" y1="48" x2="${x0 + botLen}" y2="${botY}" stroke="#3b1f4a" stroke-width="2" stroke-dasharray="5 4"/>`;
    } else {
      diff = `${brace(x0 + botLen, x0 + topLen, 166, false)}${t((2 * x0 + topLen + botLen) / 2, 192, dLabel)}
        <line x1="${x0 + topLen}" y1="${topY + h}" x2="${x0 + topLen}" y2="166" stroke="#3b1f4a" stroke-width="2" stroke-dasharray="5 4"/>`;
    }
    return `<svg class="bar-model" viewBox="0 0 ${W} 200" role="img" aria-label="Bar model">
      <text x="${x0 - 10}" y="${topY + 23}" text-anchor="end" class="bm-name">${st.K}</text>
      <text x="${x0 - 10}" y="${botY + 23}" text-anchor="end" class="bm-name">${st.U}</text>
      <rect x="${x0}" y="${topY}" width="${topLen}" height="${h}" rx="3" fill="#fdba74" stroke="#9a3412" stroke-width="2"/>
      <rect x="${x0}" y="${botY}" width="${botLen}" height="${h}" rx="3" fill="#fb923c" stroke="#9a3412" stroke-width="2"/>
      ${brace(x0, x0 + topLen, 48, true)}${t(x0 + topLen / 2, 34, topLabel)}
      ${brace(x0, x0 + botLen, 166, false)}${t(x0 + botLen / 2, 192, botLabel)}
      ${diff}</svg>`;
  }

  const cmpStoryHTML = (st) => `<div class="cmp-story"><p>${st.text}</p><p><b>${st.qText}</b></p></div>`;
  function cmpWorked(st) {
    const longer = st.uBig ? `the bar for ${st.U} is <b>longer</b>` : `the bar for ${st.U} is <b>shorter</b>`;
    const read = st.rev
      ? `${st.K} has ${st.d} ${st.word} than ${st.U}, so ${longer}.`
      : `${st.U} has ${st.d} ${st.word} than ${st.K}, so ${longer}.`;
    const how = st.add ? `To find the longer bar, <b>add</b> the extra part: ${st.a} + ${st.d} = <b>${st.x}</b>.`
      : `To find the shorter bar, <b>subtract</b> the extra part: ${st.a} − ${st.d} = <b>${st.x}</b>.`;
    const check = st.add ? `${st.x} − ${st.d} = ${st.a} and ${st.x} − ${st.a} = ${st.d}` : `${st.x} + ${st.d} = ${st.a}`;
    return `${barModel(st)}<ol class="worked"><li>${read}</li><li>${how}</li><li>${st.ans(`<b>${st.x}</b>`)}</li><li><b>Check!</b> ${check}. The answer is correct.</li></ol>`;
  }

  // Level 1: the book's steps.
  function cmpLesson(st) {
    const steps = [], push = (s) => steps.push(s);
    push({
      text: `<b>Read carefully.</b> ${st.who}${choiceBtns([st.K, st.U])}`, blanks: [], choice: st.uBig ? 1 : 0,
      voice: ['line/cmp-who'], speak: `${st.text} ${st.who}`,
      hint: `Find the words “${st.word} than” and read that sentence again slowly. Who is it about, and is it more or fewer?`,
      reveal: `${st.rev ? `${st.K} has ${st.d} ${st.word} than ${st.U}` : `${st.U} has ${st.d} ${st.word} than ${st.K}`}, so <b>${st.uBig ? st.U : st.K}</b> has more. Their bar is longer.`,
    });
    push({
      text: `<b>Look at the bar model.</b> To find the ?, do you add or subtract?${choiceBtns(['+ Add', '− Subtract'])}`, blanks: [], choice: st.add ? 0 : 1,
      voice: ['line/cmp-op'], speak: 'Look at the bar model. To find the question mark, do you add or subtract?',
      hint: 'Is the ? on the longer bar or the shorter bar? To find a longer bar, add the extra part. To find a shorter bar, take the extra part away.',
      reveal: st.add ? `The ? is the longer bar: ${st.a} and ${st.d} more. So <b>add</b>.` : `The ? is the shorter bar: ${st.a} take away ${st.d}. So <b>subtract</b>.`,
    });
    push({
      text: `<b>Write the number sentence.</b><br>${bx('s1')} ${st.add ? '+' : '−'} ${bx('s2')} = ${bx('s3')}`,
      blanks: [{ id: 's1', ans: st.a }, { id: 's2', ans: st.d }, { id: 's3', ans: st.x }], anyOrder: st.add ? ['s1', 's2'] : null,
      voice: ['line/cmp-sentence'], speak: 'Write the number sentence.',
      hint: st.add ? `Use the two numbers on the bar model, then add. Start with the ones, and regroup if you need to.`
        : 'Start with the number on the longer bar, then take away the extra part. Regroup if you need to!',
      reveal: `${st.a} ${st.add ? '+' : '−'} ${st.d} = ${st.x}.`,
    });
    push({
      text: `<b>Write the answer.</b><br>${st.ans(bx('an'))}`, blanks: [{ id: 'an', ans: st.x }],
      voice: ['line/cmp-answer'], speak: 'Now finish the answer sentence.',
      hint: 'Use the answer from your number sentence.', reveal: st.ans(st.x),
    });
    push(st.add ? {
      text: `<b>Check!</b> Subtract to check.<br>${st.x} − ${st.d} = ${bx('c1')}<br>${st.x} − ${st.a} = ${bx('c2')}`,
      blanks: [{ id: 'c1', ans: st.a }, { id: 'c2', ans: st.d }], voice: ['line/cmp-check'], speak: 'Check! Use subtraction to check your answer.',
      hint: 'If your answer is right, taking away one part leaves the other part.', reveal: `${st.x} − ${st.d} = ${st.a} and ${st.x} − ${st.a} = ${st.d}. The answer is correct!`,
    } : {
      text: `<b>Check!</b> Add to check.<br>${st.x} + ${st.d} = ${bx('c1')}`,
      blanks: [{ id: 'c1', ans: st.a }], voice: ['line/cmp-check'], speak: 'Check! Use addition to check your answer.',
      hint: `If your answer is right, adding the ${st.d} back gives the longer bar.`, reveal: `${st.x} + ${st.d} = ${st.a}. The answer is correct!`,
    });
    return {
      kind: 'steps', guided: true, steps, cmp: st, prompt: 'Solve. Use the bar model to help you.',
      board: (i) => `${cmpStoryHTML(st)}${i >= 1 ? barModel(st) : '<div class="bm-wait">📊 The bar model appears when you know who has more.</div>'}`,
      explain: cmpWorked(st),
    };
  }

  function compareQuestion(level) {
    const types = ['more', 'fewer', 'moreRev', 'fewerRev'];
    const type = level >= 3 ? pick(['more', 'fewer', 'moreRev', 'moreRev', 'fewerRev', 'fewerRev']) : pick(types);
    const st = cmpStory(level, type);
    if (level <= 1) return cmpLesson(st);

    if (level === 2 && Math.random() < 0.4) {
      // Which bar model matches the story?
      const opts = shuffle([['ok', {}], ['swap', { swap: true }], ['q', { qOnKnown: true }]]);
      return {
        kind: 'mc', layout: 'models', cmp: st, visual: cmpStoryHTML(st), prompt: 'Which bar model matches the story?',
        speak: `${st.text} ${st.qText} Which bar model matches the story?`,
        choices: opts.map(([v, o]) => ({ value: v, label: barModel(st, o) })), answer: 'ok',
        hint: `Who has more? Their bar should be longer. The ? goes on the bar you need to find: ${st.U}.`,
        explain: cmpWorked(st),
      };
    }
    if (level === 2) {
      // Choose + or −, then solve.
      return {
        kind: 'steps', guided: false, cmp: st, prompt: 'Solve. Choose + or − to solve the problem.',
        steps: [
          { text: `Do you add or subtract to find the answer?${choiceBtns(['+ Add', '− Subtract'])}`, blanks: [], choice: st.add ? 0 : 1, speak: `${st.text} ${st.qText} Do you add or subtract?` },
          { text: `${st.ans(bx('ans'))}`, blanks: [{ id: 'ans', ans: st.x }], voice: ['line/cmp-answer'], speak: 'Now finish the answer sentence.' },
        ],
        board: () => cmpStoryHTML(st), explain: cmpWorked(st),
      };
    }
    if (Math.random() < 0.25) {
      // Is the answer correct? (the usual mistake: the wrong operation)
      const wrongX = st.add ? st.a - st.d : st.a + st.d;
      const shown = Math.random() < 0.5 || wrongX <= 0 || wrongX > 999 ? st.x : wrongX;
      const kid = pick(CMP_KIDS.filter((n) => n !== st.K && n !== st.U));
      return {
        kind: 'steps', guided: false, cmp: { ...st, shown }, prompt: 'Is the answer correct? Use a bar model to check.',
        steps: [{ text: `${kid} says the answer is <b>${shown}</b>. Is that correct?${choiceBtns(['✔ Yes, correct', '✖ No, not correct'])}`, blanks: [], choice: shown === st.x ? 0 : 1, speak: `${st.text} ${st.qText} ${kid} says the answer is ${shown}. Is that correct?` }],
        board: () => cmpStoryHTML(st),
        explain: `${shown === st.x ? `Yes! ${shown} is correct.` : `No. ${kid} ${st.add ? 'subtracted' : 'added'}, but this one needs you to ${st.add ? 'add' : 'subtract'}.`}${cmpWorked(st)}`,
      };
    }
    return {
      kind: 'steps', guided: false, cmp: st, prompt: 'Solve. Use a bar model to help you.',
      steps: [{ text: `${st.ans(bx('ans'))}`, blanks: [{ id: 'ans', ans: st.x }], speak: `${st.text} ${st.qText}` }],
      board: () => cmpStoryHTML(st), explain: cmpWorked(st),
    };
  }

  // ---------- Party Pack Shop: Chapter 5, multiplication and division ----------
  // The book's way. Multiply: equal groups → add the equal groups → "3 groups of 5" → 3 × 5 = 15,
  // and arrays read by rows and by columns (3 × 5 = 5 × 3). Multiplying by 1 and by 0.
  // Divide: share equally (how many in each group?), make groups (how many groups?) and
  // repeated subtraction (12 − 4 − 4 − 4 = 0, so 12 ÷ 4 = 3). Then stories: multiply or divide?
  const MD_THINGS = [
    { e: '🧁', one: 'cupcake', many: 'cupcakes', box: ['box', 'boxes'] },
    { e: '🍪', one: 'cookie', many: 'cookies', box: ['plate', 'plates'] },
    { e: '🍭', one: 'lollipop', many: 'lollipops', box: ['party bag', 'party bags'] },
    { e: '🎀', one: 'hair bow', many: 'hair bows', box: ['pack', 'packs'] },
    { e: '🍩', one: 'donut', many: 'donuts', box: ['box', 'boxes'] },
    { e: '🍓', one: 'strawberry', many: 'strawberries', box: ['basket', 'baskets'] },
    { e: '🍎', one: 'apple', many: 'apples', box: ['bag', 'bags'] },
    { e: '🍬', one: 'candy', many: 'candies', box: ['jar', 'jars'] },
    { e: '🌷', one: 'tulip', many: 'tulips', box: ['vase', 'vases'] },
    { e: '🐚', one: 'shell', many: 'shells', box: ['bucket', 'buckets'] },
    { e: '⭐', one: 'sticker', many: 'stickers', box: ['sheet', 'sheets'] },
    { e: '💎', one: 'gem', many: 'gems', box: ['pouch', 'pouches'] },
    { e: '🎈', one: 'balloon', many: 'balloons', box: ['bunch', 'bunches'] },
    { e: '🖍️', one: 'crayon', many: 'crayons', box: ['box', 'boxes'] },
  ];
  const MD_ARRAY = [
    { e: '🧁', many: 'cupcakes', where: 'on a tray' }, { e: '🥚', many: 'eggs', where: 'in a carton' },
    { e: '🪑', many: 'chairs', where: 'for the party' }, { e: '🍩', many: 'donuts', where: 'on a tray' },
    { e: '💎', many: 'gems', where: 'in the display case' }, { e: '🪴', many: 'flowerpots', where: 'on the shelves' },
    { e: '🍪', many: 'cookies', where: 'on a baking sheet' }, { e: '💖', many: 'hearts', where: 'on a card' },
    { e: '⚽', many: 'balls', where: 'in the sports store' }, { e: '💅', many: 'nail polish bottles', where: 'on a shelf' },
    { e: '🧸', many: 'teddy bears', where: 'on the shelves' }, { e: '🥛', many: 'glasses', where: 'on the table' },
  ];
  const MD_GROWNUPS = ['Mrs. Carter', 'Mr. Lee', 'Ms. Patel', 'Mrs. Walsh', 'Mr. Kent', 'Ms. Rivera'];
  const MD_PLURAL = ['zeros', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines'];
  const mdSum = (x, times) => Array(times).fill(x).join(' + ');
  const mdChain = (tot, x, times) => [tot, ...Array(times).fill(x)].join(' − ');
  // A chain of boxes like "□ + □ + □", wrapping only before a sign, never between a sign and its box.
  const mdJoin = (parts, op) => parts.map((p, i) => (i ? `<span class="nw">${op} ${p}</span>` : p)).join(' ');
  const mdBoxes = (prefix, n) => Array.from({ length: n }, (_, i) => bx(`${prefix}${i}`));
  const mdStoryHTML = (text, q) => `<div class="cmp-story"><p>${text}</p>${q ? `<p><b>${q}</b></p>` : ''}</div>`;

  // Equal groups, each circled like the book. opts.counts: how many are in each group so far
  // (sharing); opts.crossed: groups already taken away (repeated subtraction); opts.plain: not circled.
  function mdGroups(n, k, e, opts = {}) {
    const cols = k <= 2 ? Math.max(k, 1) : k === 4 ? 2 : 3, have = opts.counts != null ? opts.counts : k;
    const ovals = Array.from({ length: n }, (_, i) => {
      const gone = i < (opts.crossed || 0);
      return `<span class="grp ${gone ? 'gone' : opts.plain ? 'plain' : ''}" style="--cols:${cols}">${Array(have).fill(`<span>${e}</span>`).join('')}</span>`;
    }).join('');
    return `<div class="grps">${ovals}</div>`;
  }
  // An array: r rows and c columns. hl outlines each 'row' or each 'col'.
  function mdArray(r, c, e, hl) {
    const line = (len, on) => `<span class="arr-line ${on ? 'hl' : ''}">${Array(len).fill(`<span>${e}</span>`).join('')}</span>`;
    return hl === 'col' ? `<div class="arr cols">${Array(c).fill(line(r, true)).join('')}</div>`
      : `<div class="arr rows">${Array(r).fill(line(c, hl === 'row')).join('')}</div>`;
  }
  // Sharing: the pile still to share, and the groups filling up one round at a time.
  function mdShareBoard(t, g, e, dealt, button) {
    const left = t.tot - dealt * g;
    const pile = left ? `<div class="md-pile">${Array(left).fill(`<span>${t.e}</span>`).join('')}</div>` : '<div class="md-pile done">All shared! ✔</div>';
    const btn = button && left ? `<button class="btn primary deal-btn">🤲 Share: 1 in each ${t.box[0]}</button>` : '';
    return `${pile}${btn}${mdGroups(g, e, t.e, { counts: dealt })}`;
  }

  // ----- Stories (Lesson 3): a × b = c, or c ÷ b = a -----
  const MD_MUL = [
    (a, b, N) => ({ e: '⭐', text: `${N} buys ${a} packs of stickers. Each pack has ${b} stickers.`, q: `How many stickers does ${N} buy in all?`, ans: (x) => `${N} buys ${x} stickers.` }),
    (a, b, N, T) => ({ e: '🥕', text: `There are ${a} children. ${T} gives each child ${b} carrot magnets.`, q: `How many magnets does ${T} give out?`, ans: (x) => `${T} gives out ${x} magnets.` }),
    (a, b, N) => ({ e: '🥜', text: `${N} has ${a} jars. ${N} puts ${b} almonds into each jar.`, q: `How many almonds does ${N} have?`, ans: (x) => `${N} has ${x} almonds.` }),
    (a, b) => ({ e: '🧁', text: `The bakery fills ${a} boxes. There are ${b} cupcakes in each box.`, q: 'How many cupcakes are there altogether?', ans: (x) => `There are ${x} cupcakes altogether.` }),
    (a, b) => ({ e: '💅', arr: true, text: `A shelf has ${a} rows of nail polish. Each row has ${b} bottles.`, q: 'How many bottles are on the shelf?', ans: (x) => `There are ${x} bottles on the shelf.` }),
    (a, b, N) => ({ e: '🪙', text: `${N} saves $${b} a day for ${a} days.`, q: `How much money does ${N} save?`, ans: (x) => `${N} saves $${x}.` }),
    (a, b, N) => ({ e: '🎁', text: `${N} opens a big present. Inside are ${a} medium boxes. Each medium box has ${b} small boxes.`, q: 'How many small boxes are there in all?', ans: (x) => `There are ${x} small boxes in all.` }),
    (a, b) => ({ e: '🎀', text: `${capFirst(words(a))} friends each buy ${b} hair clips at the mall.`, q: 'How many hair clips do they buy altogether?', ans: (x) => `They buy ${x} hair clips altogether.` }),
    (a, b, N, T) => ({ e: '📕', text: `${T} gives ${b} books to each of ${a} students.`, q: `How many books does ${T} give away altogether?`, ans: (x) => `${T} gives away ${x} books.` }),
    (a, b) => ({ e: '🔵', text: `There are ${a} cups. Each cup has ${b} marbles.`, q: 'How many marbles are in the cups in all?', ans: (x) => `There are ${x} marbles in all.` }),
    (a, b, N) => ({ e: '🌭', text: `${N} buys ${a} bags of hot dog buns for a barbecue. Each bag has ${b} buns.`, q: `How many buns does ${N} have in all?`, ans: (x) => `${N} has ${x} buns in all.` }),
    (a, b) => ({ e: '🪑', arr: true, text: `There are ${a} rows of chairs at the fashion show. Each row has ${b} chairs.`, q: 'How many chairs are there?', ans: (x) => `There are ${x} chairs.` }),
  ];
  // Sharing: c things shared equally into b groups. How many in each group?
  const MD_SHARE = [
    (c, b, N, T) => ({ e: '🖍️', text: `${T} has ${c} markers. ${T} divides them equally among ${b} children.`, q: 'How many markers does each child get?', ans: (x) => `Each child gets ${x} markers.` }),
    (c, b) => ({ e: '🎈', text: `A clown has ${c} balloons. The clown gives an equal number to ${b} children.`, q: 'How many balloons does each child get?', ans: (x) => `Each child gets ${x} balloons.` }),
    (c, b, N) => ({ e: '🪴', arr: true, text: `${N} puts ${c} flowerpots in ${b} rows. Each row has the same number of flowerpots.`, q: 'How many flowerpots are in each row?', ans: (x) => `There are ${x} flowerpots in each row.` }),
    (c, b) => ({ e: '🍪', text: `The cookie shop packs ${c} cookies equally into ${b} boxes.`, q: 'How many cookies are in each box?', ans: (x) => `There are ${x} cookies in each box.` }),
    (c, b, N) => ({ e: '⭐', text: `${N} has ${c} stickers. ${N} gives them equally to ${b} friends.`, q: 'How many stickers does each friend get?', ans: (x) => `Each friend gets ${x} stickers.` }),
    (c, b) => ({ e: '🥚', text: `The farm stand divides ${c} eggs equally into ${b} baskets.`, q: 'How many eggs are in each basket?', ans: (x) => `There are ${x} eggs in each basket.` }),
    (c, b, N) => ({ e: '🦴', text: `${N} takes ${c} dog biscuits from a tin. ${N} gives an equal number of biscuits to each of ${b} dogs.`, q: 'How many biscuits does each dog get?', ans: (x) => `Each dog gets ${x} biscuits.` }),
    (c, b) => ({ e: '💎', text: `The jewelry store puts ${c} gems equally into ${b} display cases.`, q: 'How many gems are in each case?', ans: (x) => `There are ${x} gems in each case.` }),
  ];
  // Grouping: c things put into groups of b. How many groups?
  const MD_GROUP = [
    (c, b, N, T) => ({ e: '🥧', text: `${T} bakes ${c} pies. ${T} puts ${b} pies in each box.`, q: 'How many boxes are needed?', ans: (x) => `${T} needs ${x} boxes.` }),
    (c, b) => ({ e: '🐚', text: `Some children collect ${c} shells. Each child gets ${b} shells.`, q: 'How many children are there altogether?', ans: (x) => `There are ${x} children altogether.` }),
    (c, b, N) => ({ e: '🪙', text: `${N} saves $${b} a day.`, q: `How many days will it take ${N} to save $${c}?`, ans: (x) => `It will take ${x} days.` }),
    (c, b, N) => ({ e: '🍎', text: `${N} sells bags of apples at the school fair. ${N} has ${c} apples and puts ${b} apples in each bag.`, q: 'How many bags can be filled?', ans: (x) => `${N} can fill ${x} bags.` }),
    (c, b, N, T) => ({ e: '⭐', text: `${T} has ${c} stickers. ${T} gives ${N} ${b} stickers each time ${N} finishes reading a book.`, q: `How many books must ${N} read to get all ${c} stickers?`, ans: (x) => `${N} must read ${x} books.` }),
    (c, b, N) => ({ e: '📿', text: `${N} has ${c} beads. Each bracelet needs ${b} beads.`, q: 'How many bracelets can be made?', ans: (x) => `${N} can make ${x} bracelets.` }),
    (c, b) => ({ e: '🥞', text: `The café divides ${c} pancakes onto plates, with ${b} pancakes on each plate.`, q: 'How many plates of pancakes are there?', ans: (x) => `There are ${x} plates of pancakes.` }),
    (c, b, N) => ({ e: '🏀', text: `${N} has ${c} basketball cards. ${N} gives the cards to some friends. Each friend gets ${b} cards.`, q: 'How many friends are there?', ans: (x) => `There are ${x} friends.` }),
  ];
  // kind: mul (a groups of b) | share (c shared into a groups: c ÷ a = b) | group (c in groups of b: c ÷ b = a).
  function mdStory(level, kind) {
    const a = level >= 3 ? rand(2, 8) : rand(2, 5);
    let b = level >= 3 ? rand(2, 9) : rand(2, 6);
    while (a * b > (level >= 3 ? 60 : 30)) b--;
    const c = a * b, N = pick(CMP_KIDS), T = pick(MD_GROWNUPS);
    if (kind === 'mul') return { ...pick(MD_MUL)(a, b, N, T), kind, mul: true, x: a, y: b, z: c, op: '×', groups: a, each: b };
    if (kind === 'share') return { ...pick(MD_SHARE)(c, a, N, T), kind, mul: false, x: c, y: a, z: b, op: '÷', groups: a, each: b };
    return { ...pick(MD_GROUP)(c, b, N, T), kind, mul: false, x: c, y: b, z: a, op: '÷', groups: a, each: b };
  }
  const mdStoryPic = (st) => (st.arr ? mdArray(st.groups, st.each, st.e) : mdGroups(st.groups, st.each, st.e));
  function mdStoryWorked(st) {
    const why = st.mul ? `There are ${st.x} equal groups of ${st.y}. To put equal groups together, <b>multiply</b>.`
      : st.kind === 'share' ? `${st.x} are shared equally into ${st.y} groups. To find how many are in each group, <b>divide</b>.`
        : `${st.x} are put into groups of ${st.y}. To find how many groups, <b>divide</b>.`;
    const help = st.mul ? `Add the equal groups: ${mdSum(st.y, st.x)} = ${st.z}`
      : `Subtract ${st.y} until you get 0: ${mdChain(st.x, st.y, st.z)} = 0. That is ${st.z} times.`;
    return `<ol class="worked"><li>${why}</li><li><b>${st.x} ${st.op} ${st.y} = ${st.z}</b><br><small>${help}</small></li><li>${st.ans(`<b>${st.z}</b>`)}</li></ol>`;
  }
  const MD_OP_HINT = 'Multiply when you put equal groups together to find how many in all. Divide when you share a total equally, or put a total into equal groups.';

  // ----- Level 1: learn it step by step, the book's way -----
  function mdLessonGroups() {
    const t = pick(MD_THINGS), n = rand(2, 5), k = rand(2, 6), tot = n * k, [box, boxes] = t.box;
    const adds = mdJoin(mdBoxes('a', n), '+');
    const steps = [
      { text: `How many ${boxes} are there? ${bx('n')}<br>How many ${t.many} are in each ${box}? ${bx('k')}`,
        blanks: [{ id: 'n', ans: n }, { id: 'k', ans: k }], voice: ['line/md-count'], speak: 'Count the groups. Then count how many are in each group.',
        hint: `Count the circles first. Then count the ${t.many} in just one circle.`, reveal: `There are ${n} ${boxes}. Each ${box} has ${k} ${t.many}.` },
      { text: `<b>Add the equal groups.</b><br>${adds} <span class="nw">= ${bx('at')}</span>`,
        blanks: [...Array.from({ length: n }, (_, i) => ({ id: `a${i}`, ans: k })), { id: 'at', ans: tot }], voice: ['line/md-add'], speak: 'Add the equal groups.',
        hint: `Write ${k} in a box for each ${box}. Then add them all up. You can count on by ${k}s.`, reveal: `${mdSum(k, n)} = ${tot}` },
      { text: `${bx('g1')} groups of ${bx('g2')} = ${bx('g3')}<br>${bx('x1')} × ${bx('x2')} = ${bx('x3')}<small class="md-note">× is read as <b>times</b>. It means to multiply, or to put all the equal groups together.</small>`,
        blanks: [{ id: 'g1', ans: n }, { id: 'g2', ans: k }, { id: 'g3', ans: tot }, { id: 'x1', ans: n }, { id: 'x2', ans: k }, { id: 'x3', ans: tot }], anyOrder: ['x1', 'x2'],
        voice: ['line/md-times'], speak: 'Now write it as groups of, and as a multiplication sentence.',
        hint: `First write how many groups, then how many in each group. The total is the same as your addition!`, reveal: `${n} groups of ${k} = ${tot}<br>${n} × ${k} = ${tot}` },
      { text: `There are ${bx('in')} ${t.many} in all.`, blanks: [{ id: 'in', ans: tot }], voice: ['line/md-in-all'], speak: 'How many are there in all?',
        hint: 'Use the answer from your multiplication sentence.', reveal: `There are ${tot} ${t.many} in all.` },
    ];
    return {
      kind: 'steps', guided: true, steps, prompt: `How many ${t.many} are there in all?`,
      board: () => mdGroups(n, k, t.e),
      explain: `<ol class="worked"><li>There are ${n} equal groups. Each group has ${k} ${t.many}.</li><li>${mdSum(k, n)} = ${tot}</li><li>${n} groups of ${k} = ${tot}</li><li><b>${n} × ${k} = ${tot}</b>: ${words(n)} times ${words(k)} is equal to ${words(tot)}.</li></ol>`,
    };
  }

  function mdLessonArray() {
    const t = pick(MD_ARRAY), r = rand(2, 4);
    let c; do { c = rand(3, 6); } while (c === r);
    const tot = r * c;
    const steps = [
      { text: `There are ${bx('r')} rows.<br>Each row has ${bx('c')} ${t.many}.`, blanks: [{ id: 'r', ans: r }, { id: 'c', ans: c }],
        voice: ['line/md-rows'], speak: 'Look at the rows. A row goes across. How many rows are there? How many are in each row?',
        hint: `A row goes across ↔. Count the rows, then count the ${t.many} in just one row.`, reveal: `There are ${r} rows. Each row has ${c} ${t.many}.` },
      { text: `${bx('a1')} × ${bx('a2')} = ${bx('a3')}`, blanks: [{ id: 'a1', ans: r }, { id: 'a2', ans: c }, { id: 'a3', ans: tot }], anyOrder: ['a1', 'a2'],
        voice: ['line/md-mult-sentence'], speak: 'Write the multiplication sentence.',
        hint: `${capFirst(words(r))} rows of ${c}. Add ${mdSum(c, r)} to find how many in all.`, reveal: `${r} × ${c} = ${tot}` },
      { text: `There are ${bx('cc')} columns.<br>Each column has ${bx('cr')} ${t.many}.`, blanks: [{ id: 'cc', ans: c }, { id: 'cr', ans: r }],
        voice: ['line/md-cols'], speak: 'Now look at the columns. A column goes up and down. How many columns are there? How many are in each column?',
        hint: `A column goes up and down ↕. Count the columns, then count the ${t.many} in just one column.`, reveal: `There are ${c} columns. Each column has ${r} ${t.many}.` },
      { text: `${bx('b1')} × ${bx('b2')} = ${bx('b3')}<br>There are ${bx('in')} ${t.many} in all.`,
        blanks: [{ id: 'b1', ans: c }, { id: 'b2', ans: r }, { id: 'b3', ans: tot }, { id: 'in', ans: tot }], anyOrder: ['b1', 'b2'],
        voice: ['line/md-mult-sentence'], speak: 'Write the multiplication sentence.',
        hint: 'It is the same array, just counted a different way. Do you get the same total?', reveal: `${c} × ${r} = ${tot}. There are ${tot} ${t.many} in all.` },
    ];
    return {
      kind: 'steps', guided: true, steps, prompt: `The ${t.many} ${t.where} are in rows and columns. This is an <b>array</b>.`,
      board: (i) => mdArray(r, c, t.e, i <= 1 ? 'row' : 'col'),
      explain: `<ol class="worked"><li>${r} rows, ${c} in each row: <b>${r} × ${c} = ${tot}</b></li><li>${c} columns, ${r} in each column: <b>${c} × ${r} = ${tot}</b></li><li>${r} × ${c} = ${c} × ${r}. The order you multiply does not change the answer!</li></ol>`,
    };
  }

  function mdLessonZeroOne() {
    const v = pick([0, 1]), n = rand(3, 6), t = pick([{ e: '🍎', many: 'apples' }, { e: '🫑', many: 'peppers' }, { e: '🧁', many: 'cupcakes' }, { e: '🍩', many: 'donuts' }]);
    const adds = mdJoin(mdBoxes('a', n), '+');
    const rule = v ? `Any number multiplied by 1 is the number itself: ${n} × 1 = ${n}.` : `Any number multiplied by 0 is 0: ${n} × 0 = 0.`;
    const steps = [
      { text: `<b>Add the equal groups.</b><br>${adds} <span class="nw">= ${bx('at')}</span>`, blanks: [...Array.from({ length: n }, (_, i) => ({ id: `a${i}`, ans: v })), { id: 'at', ans: n * v }],
        voice: ['line/md-add'], speak: 'Add the equal groups.',
        hint: v ? 'There is 1 on each plate. Write 1 in each box, then add.' : 'There is nothing on the plates! How many is nothing?', reveal: `${mdSum(v, n)} = ${n * v}` },
      { text: `There are ${n} groups of ${v}.<br>${n} × ${bx('m')} = ${bx('p')}`, blanks: [{ id: 'm', ans: v }, { id: 'p', ans: n * v }],
        voice: ['line/md-mult-sentence'], speak: 'Write the multiplication sentence.',
        hint: `How many are on each plate? Your addition already found the total.`, reveal: `${n} × ${v} = ${n * v}` },
      { text: `What do you notice? Any number multiplied by ${v} is…${choiceBtns(['0', 'the number itself'])}`, blanks: [], choice: v ? 1 : 0,
        voice: ['line/md-notice'], speak: `What pattern do you notice? Any number multiplied by ${v} is what?`,
        hint: `Look at your answer: ${n} × ${v} = ${n * v}. Is it 0, or the number you started with?`, reveal: rule },
    ];
    return {
      kind: 'steps', guided: true, steps, prompt: `How many ${t.many} are there in all?`,
      board: () => mdGroups(n, v, t.e),
      explain: `<ol class="worked"><li>There are ${n} plates with ${v ? '1 on each plate' : 'nothing on the plates'}.</li><li>${mdSum(v, n)} = ${n * v}, so <b>${n} × ${v} = ${n * v}</b>.</li><li>${rule}</li></ol>`,
    };
  }

  function mdLessonShare() {
    const t0 = pick(MD_THINGS), g = rand(2, 4), e = rand(2, 5), tot = g * e, N = pick(CMP_KIDS), [box, boxes] = t0.box, t = { ...t0, tot };
    const story = `${N} has ${tot} ${t.many}. ${N} wants to <b>divide</b> them into ${g} <b>equal groups</b>, with the same number in each ${box}.`;
    const steps = [
      { text: `<b>Share them equally.</b> Tap <b>Share</b> to put 1 ${t.one} in each ${box}. Keep going until none are left.`, blanks: [], deal: e,
        voice: ['line/md-share'], speak: 'Share them equally. Tap share to put one in each group, until there are none left.' },
      { text: `There are ${bx('e')} ${t.many} in each ${box}.`, blanks: [{ id: 'e', ans: e }], voice: ['line/md-each'], speak: 'How many are in each group?',
        hint: `Count the ${t.many} in just one ${box}.`, reveal: `There are ${e} ${t.many} in each ${box}.` },
      { text: `${bx('d1')} ÷ ${bx('d2')} = ${bx('d3')}<small class="md-note">÷ is read as <b>divided by</b>. ${tot} ÷ ${g} is “${words(tot)} divided by ${words(g)}”.</small>`,
        blanks: [{ id: 'd1', ans: tot }, { id: 'd2', ans: g }, { id: 'd3', ans: e }], voice: ['line/md-div-sentence'], speak: 'Write the division sentence.',
        hint: `Start with how many ${t.many} there are in all. Divide by the number of ${boxes}. The answer is how many are in each ${box}.`,
        reveal: `${tot} ÷ ${g} = ${e}: ${words(tot)} divided by ${words(g)} is equal to ${words(e)}.` },
      { text: `<b>Check!</b> Put the equal groups back together.<br>${g} × ${e} = ${bx('ck')}`, blanks: [{ id: 'ck', ans: tot }], voice: ['line/md-check'], speak: 'Check! Put the equal groups back together.',
        hint: `${g} groups of ${e}: add ${mdSum(e, g)}. Do you get the number you started with?`, reveal: `${g} × ${e} = ${tot}. That is how many ${N} started with, so the answer is correct!` },
    ];
    return {
      kind: 'steps', guided: true, steps, prompt: `How many ${t.many} go in each ${box}?`,
      board: (i) => `${mdStoryHTML(story)}${mdShareBoard(t, g, e, i === 0 ? (R && R.dealt) || 0 : e, i === 0)}`,
      explain: `<ol class="worked"><li>${tot} ${t.many} shared equally into ${g} ${boxes}.</li><li><b>${tot} ÷ ${g} = ${e}</b></li><li>There are ${e} ${t.many} in each ${box}.</li><li><b>Check!</b> ${g} × ${e} = ${tot} ✔</li></ol>`,
    };
  }

  function mdLessonSubtract() {
    const t = pick(MD_THINGS), s = rand(2, 5), q = rand(3, 4), tot = s * q, N = pick(CMP_KIDS);
    const steps = Array.from({ length: q }, (_, i) => {
      const left = tot - i * s;
      return {
        text: `Give ${s} ${t.many} to ${i ? 'the next' : 'the first'} friend.<br>${left} − ${s} = ${bx(`s${i}`)}`, blanks: [{ id: `s${i}`, ans: left - s }],
        voice: [i ? 'line/md-sub-again' : 'line/md-sub-first'], speak: i ? 'Subtract another group. How many are left now?' : 'Subtract one group. How many are left?',
        hint: `Take away one group of ${s} from ${left}. How many are left?`, reveal: `${left} − ${s} = ${left - s}. ${left - s ? `There are ${left - s} left.` : 'None are left!'}`,
      };
    });
    steps.push({ text: `${mdChain(tot, s, q)} = 0<br>Groups of ${s} are subtracted ${bx('tm')} times.`, blanks: [{ id: 'tm', ans: q }],
      voice: ['line/md-sub-times'], speak: 'You got to zero! How many times did you subtract the group?',
      hint: `Count the groups that are crossed out, or count the ${s}s in the number sentence.`, reveal: `Groups of ${s} are subtracted ${q} times.` });
    steps.push({ text: `So, ${tot} ÷ ${s} = ${bx('dv')}<br>${bx('an')} friends get ${t.many}.`, blanks: [{ id: 'dv', ans: q }, { id: 'an', ans: q }],
      voice: ['line/md-sub-answer'], speak: 'The number of times is the answer. Write the division sentence.',
      hint: 'The number of times you subtracted is the answer!', reveal: `${tot} ÷ ${s} = ${q}. ${q} friends get ${t.many}.` });
    return {
      kind: 'steps', guided: true, steps, prompt: 'Use repeated subtraction to divide.',
      board: (i) => `${mdStoryHTML(`${N} has ${tot} ${t.many}. ${N} gives ${s} ${t.many} to each friend.`, `How many friends get ${t.many}?`)}${mdGroups(q, s, t.e, { crossed: Math.min(i, q), plain: true })}`,
      explain: `<ol class="worked"><li>Subtract groups of ${s} until you have 0: ${mdChain(tot, s, q)} = 0</li><li>Count the number of times you subtract: ${q} times.</li><li>The number of times is the answer: <b>${tot} ÷ ${s} = ${q}</b></li><li>${q} friends get ${t.many}.</li></ol>`,
    };
  }

  function mdStorySteps(st, guided) {
    const sentence = { text: `<b>Write the number sentence.</b><br>${bx('a')} ${st.op} ${bx('b')} = ${bx('c')}`,
      blanks: [{ id: 'a', ans: st.x }, { id: 'b', ans: st.y }, { id: 'c', ans: st.z }], anyOrder: st.mul ? ['a', 'b'] : null,
      voice: ['line/md-solve'], speak: 'Write the number sentence. Then solve.',
      hint: st.mul ? `How many groups? How many in each group? You can add ${st.y} again and again: ${st.x} times.`
        : `Start with the total, ${st.x}. You can subtract ${st.y} again and again until you get 0. Count how many times!`,
      reveal: `${st.x} ${st.op} ${st.y} = ${st.z}` };
    return [
      { text: `${guided ? '<b>Read carefully.</b> ' : ''}Is this a multiplication or a division problem?${choiceBtns(['× Multiply', '÷ Divide'])}`, blanks: [], choice: st.mul ? 0 : 1,
        voice: ['line/md-which-op'], speak: `${st.text} ${st.q} Is this a multiplication problem, or a division problem?`,
        hint: MD_OP_HINT, reveal: st.mul ? `There are ${st.x} equal groups of ${st.y}, and you need how many in all. <b>Multiply.</b>`
          : st.kind === 'share' ? `${st.x} are shared equally into ${st.y} groups. <b>Divide.</b>` : `${st.x} are put into groups of ${st.y}. <b>Divide.</b>` },
      sentence,
      { text: st.ans(bx('an')), blanks: [{ id: 'an', ans: st.z }], voice: ['line/cmp-answer'], speak: 'Now finish the answer sentence.',
        hint: 'Use the answer from your number sentence.', reveal: st.ans(st.z) },
    ];
  }
  function mdLessonStory() {
    const st = mdStory(1, pick(['mul', 'share', 'group']));
    return {
      kind: 'steps', guided: true, steps: mdStorySteps(st, true), prompt: 'Solve. Is it multiplication or division?',
      board: () => `${mdStoryHTML(st.text, st.q)}${mdStoryPic(st)}`, explain: mdStoryWorked(st),
    };
  }

  // ----- Levels 2 and 3: on your own, like the book's "Let's Practise" and the test -----
  const mdMissing = (board, steps, explain, extra = {}) => ({ kind: 'steps', guided: false, prompt: 'What are the missing numbers?', steps, board: () => board, explain, ...extra });

  function mdQGroupsPic(level) {
    const t = pick(MD_THINGS), n = rand(2, level >= 3 ? 6 : 5), k = rand(2, level >= 3 ? 8 : 6), tot = n * k;
    const form = pick(['given', 'fill', 'groups']);
    let text, blanks, anyOrder = null;
    if (form === 'given') {
      text = `${mdSum(k, n)} = ${bx('s')}<br>${n} × ${k} = ${bx('m')}<br>There are ${bx('in')} ${t.many} in all.`;
      blanks = [{ id: 's', ans: tot }, { id: 'm', ans: tot }, { id: 'in', ans: tot }];
    } else if (form === 'fill') {
      text = `${mdJoin(mdBoxes('a', n), '+')} <span class="nw">= ${bx('s')}</span><br>${n} × ${bx('k')} = ${bx('m')}<br>There are ${bx('in')} ${t.many} in all.`;
      blanks = [...Array.from({ length: n }, (_, i) => ({ id: `a${i}`, ans: k })), { id: 's', ans: tot }, { id: 'k', ans: k }, { id: 'm', ans: tot }, { id: 'in', ans: tot }];
    } else {
      text = `${bx('g1')} groups of ${bx('g2')} = ${bx('g3')}<br>${bx('x1')} × ${bx('x2')} = ${bx('x3')}`;
      blanks = [{ id: 'g1', ans: n }, { id: 'g2', ans: k }, { id: 'g3', ans: tot }, { id: 'x1', ans: n }, { id: 'x2', ans: k }, { id: 'x3', ans: tot }];
      anyOrder = ['x1', 'x2'];
    }
    return mdMissing(`<p class="md-q">How many ${t.many} are there in all?</p>${mdGroups(n, k, t.e)}`,
      [{ text, blanks, anyOrder, voice: ['line/md-missing'], speak: `How many ${t.many} are there in all? What are the missing numbers?` }],
      `<ol class="worked"><li>${n} groups of ${k}: ${mdSum(k, n)} = ${tot}</li><li><b>${n} × ${k} = ${tot}</b></li><li>There are ${tot} ${t.many} in all.</li></ol>`);
  }

  function mdQArray(level) {
    const t = pick(MD_ARRAY), r = rand(2, level >= 3 ? 5 : 4);
    let c; do { c = rand(3, level >= 3 ? 8 : 6); } while (c === r);
    const tot = r * c, cols = Math.random() < 0.4, [n, k, what] = cols ? [c, r, 'column'] : [r, c, 'row'];
    return mdMissing(mdArray(r, c, t.e, level >= 3 ? null : cols ? 'col' : 'row'), [{
      text: `There are ${bx('n')} ${what}s of ${t.many}.<br>Each ${what} has ${bx('k')} ${t.many}.<br>${bx('x1')} × ${bx('x2')} = ${bx('x3')}<br>There are ${bx('in')} ${t.many} in all.`,
      blanks: [{ id: 'n', ans: n }, { id: 'k', ans: k }, { id: 'x1', ans: n }, { id: 'x2', ans: k }, { id: 'x3', ans: tot }, { id: 'in', ans: tot }], anyOrder: ['x1', 'x2'],
      voice: [cols ? 'line/md-cols' : 'line/md-rows'], speak: `Tell a multiplication story. Count the ${what}s, and how many are in each ${what}.`,
    }], `<ol class="worked"><li>There are ${n} ${what}s. Each ${what} has ${k} ${t.many}.</li><li><b>${n} × ${k} = ${tot}</b> (${mdSum(k, n)} = ${tot})</li><li>There are ${tot} ${t.many} in all.</li></ol>`,
    { prompt: 'Tell a multiplication story. Write the multiplication sentence.' });
  }

  function mdQNamed(level) {
    const a = rand(2, 5), b = rand(2, level >= 3 ? 9 : 6), tot = a * b, name = `${a} ${MD_PLURAL[b]}`;
    const pic = level <= 2 ? mdGroups(a, b, pick(MD_THINGS).e) : '';
    const step = Math.random() < 0.5
      ? { text: `${name} = ${mdJoin(mdBoxes('n', a), '+')} <span class="nw">= ${bx('t')}</span>`, blanks: [...Array.from({ length: a }, (_, i) => ({ id: `n${i}`, ans: b })), { id: 't', ans: tot }] }
      : { text: `${name} = ${bx('g')} groups of ${bx('k')} = ${bx('t')}`, blanks: [{ id: 'g', ans: a }, { id: 'k', ans: b }, { id: 't', ans: tot }] };
    return mdMissing(pic, [{ ...step, voice: ['line/md-missing'], speak: `${a} ${MD_PLURAL[b]}. What are the missing numbers?` }],
      `<b>${name}</b> means ${a} groups of ${b}: ${mdSum(b, a)} = <b>${tot}</b>. So ${a} × ${b} = ${tot}.`);
  }

  function mdQZeroOne(level) {
    if (level <= 2 && Math.random() < 0.5) {
      const v = pick([0, 1]), n = rand(3, 6), e = pick(['🍎', '🫑', '🧁', '🍩']);
      return mdMissing(`<p class="md-q">How many are there in all?</p>${mdGroups(n, v, e)}`, [{
        text: `${mdJoin(mdBoxes('a', n), '+')} <span class="nw">= ${bx('s')}</span><br>${n} × ${bx('m')} = ${bx('p')}`,
        blanks: [...Array.from({ length: n }, (_, i) => ({ id: `a${i}`, ans: v })), { id: 's', ans: n * v }, { id: 'm', ans: v }, { id: 'p', ans: n * v }],
        voice: ['line/md-missing'], speak: 'How many are there in all? What are the missing numbers?',
      }], `${mdSum(v, n)} = ${n * v}, so <b>${n} × ${v} = ${n * v}</b>. ${v ? 'Any number multiplied by 1 is the number itself.' : 'Any number multiplied by 0 is 0.'}`);
    }
    const a = rand(2, 12), b = rand(2, 12);
    return mdMissing('', [{
      text: `${a} × 1 = ${bx('p')}<br>${b} × 0 = ${bx('q')}`, blanks: [{ id: 'p', ans: a }, { id: 'q', ans: 0 }],
      voice: ['line/md-missing'], speak: `${a} times 1, and ${b} times 0. What are the missing numbers?`,
    }], `<ol class="worked"><li>Any number multiplied by 1 is the number itself: <b>${a} × 1 = ${a}</b></li><li>Any number multiplied by 0 is 0: <b>${b} × 0 = 0</b></li></ol>`);
  }

  // Divide with a picture: share equally (how many in each?) or make groups (how many groups?).
  function mdQDivPic(level, kind) {
    const t = pick(MD_THINGS), g = rand(2, level >= 3 ? 7 : 5), e = rand(2, level >= 3 ? 8 : 6), tot = g * e, [box, boxes] = t.box;
    const share = kind === 'share';
    const lead = share ? `Divide ${tot} ${t.many} equally into ${g} ${boxes}.` : `Divide ${tot} ${t.many} into ${boxes}, with ${e} ${t.many} in each ${box}.`;
    const [d, q] = share ? [g, e] : [e, g];
    return mdMissing(`${mdStoryHTML(lead)}${mdGroups(g, e, t.e)}`, [{
      text: `${tot} ÷ ${bx('d')} = ${bx('q')}<br>${share ? `There are ${bx('an')} ${t.many} in each ${box}.` : `There are ${bx('an')} ${boxes}.`}`,
      blanks: [{ id: 'd', ans: d }, { id: 'q', ans: q }, { id: 'an', ans: q }], voice: ['line/md-missing'], speak: `${lead.replace(/<[^>]+>/g, '')} What are the missing numbers?`,
    }], `<ol class="worked"><li>${share ? `Share ${tot} equally into ${g} groups. How many in each group?` : `Put ${tot} into groups of ${e}. How many groups?`}</li><li><b>${tot} ÷ ${d} = ${q}</b></li><li>${share ? `There are ${e} ${t.many} in each ${box}.` : `There are ${g} ${boxes}.`}</li></ol>`);
  }

  function mdQRepSub(level) {
    const s = rand(2, level >= 3 ? 6 : 5), q = rand(3, level >= 3 ? 7 : 5), tot = s * q;
    return mdMissing(`<div class="md-sentence">${tot} ÷ ${s} = ?</div>`, [{
      text: `${mdJoin([tot, ...mdBoxes('c', q)], '−')} <span class="nw">= 0</span><br>Subtract groups of ${ONES[s]} ${bx('tm')} times.<br>So, ${tot} ÷ ${s} = ${bx('dv')}`,
      blanks: [...Array.from({ length: q }, (_, i) => ({ id: `c${i}`, ans: s })), { id: 'tm', ans: q }, { id: 'dv', ans: q }],
      voice: ['line/md-missing-sub'], speak: `${tot} divided by ${s}. What are the missing numbers? Use repeated subtraction to find out.`,
    }], `<ol class="worked"><li>Subtract groups of ${s} until you have 0: ${mdChain(tot, s, q)} = 0</li><li>Groups of ${ONES[s]} are subtracted ${q} times.</li><li><b>${tot} ÷ ${s} = ${q}</b></li></ol>`,
    { prompt: 'What are the missing numbers? Use repeated subtraction to find out.' });
  }

  function mdQArrayDiv(level) {
    const t = pick(MD_ARRAY), r = rand(2, level >= 3 ? 5 : 4);
    let c; do { c = rand(3, level >= 3 ? 8 : 6); } while (c === r);
    const tot = r * c;
    if (Math.random() < 0.4) {
      const lead = `Arrange ${tot} ${t.many} in rows, with ${c} ${t.many} in each row.`;
      return mdMissing(`${mdStoryHTML(lead)}${mdArray(r, c, t.e, level >= 3 ? null : 'row')}`, [{
        text: `${tot} ÷ ${bx('d')} = ${bx('q')}<br>There are ${bx('an')} rows of ${t.many}.`, blanks: [{ id: 'd', ans: c }, { id: 'q', ans: r }, { id: 'an', ans: r }],
        voice: ['line/md-missing'], speak: `${lead} What are the missing numbers?`,
      }], `${tot} in rows of ${c}: <b>${tot} ÷ ${c} = ${r}</b>. There are ${r} rows of ${t.many}.`);
    }
    return {
      kind: 'steps', guided: false, prompt: 'What are the missing numbers?',
      steps: [
        { text: `There are ${bx('c')} ${t.many} in each row.<br>There are ${bx('r')} rows.<br>${tot} ÷ ${c} = ${bx('q')}`, blanks: [{ id: 'c', ans: c }, { id: 'r', ans: r }, { id: 'q', ans: r }],
          voice: ['line/md-rows'], speak: `There are ${tot} ${t.many}. Look at the rows. What are the missing numbers?` },
        { text: `There are ${bx('cr')} ${t.many} in each column.<br>There are ${bx('cc')} columns.<br>${tot} ÷ ${bx('d2')} = ${bx('q2')}`,
          blanks: [{ id: 'cr', ans: r }, { id: 'cc', ans: c }, { id: 'd2', ans: r }, { id: 'q2', ans: c }],
          voice: ['line/md-cols'], speak: 'Now look at the columns. What are the missing numbers?' },
      ],
      board: (i) => `${mdStoryHTML(`There are ${tot} ${t.many}.`)}${mdArray(r, c, t.e, i ? 'col' : 'row')}`,
      explain: `<ol class="worked"><li>${r} rows with ${c} in each row: <b>${tot} ÷ ${c} = ${r}</b></li><li>${c} columns with ${r} in each column: <b>${tot} ÷ ${r} = ${c}</b></li></ol>`,
    };
  }

  // "Which set does not belong?" Three ways to write the same equal groups, and one that is different.
  function mdQNotBelong(level) {
    const a = rand(2, level >= 3 ? 5 : 4);
    let b; do { b = rand(2, level >= 3 ? 9 : 8); } while (b === a);
    const tot = a * b;
    const same = shuffle([[String(tot), tot], [mdSum(b, a), tot], [`${a} groups of ${b}`, tot], [`${a} ${MD_PLURAL[b]}`, tot], [`${a} × ${b}`, tot]]).slice(0, 3);
    const odds = [[`${b} + ${a}`, a + b], [`${a}${b}`, 10 * a + b], [`${a} groups of ${b + 1}`, a * (b + 1)], [`${a + 1} × ${b}`, (a + 1) * b]];
    if (a <= 3) odds.push([Array(a).fill(`${a} + ${b}`).join(' + '), a * (a + b)]);
    const odd = pick(odds);
    const all = shuffle([...same, odd]);
    return {
      kind: 'mc', layout: 'md-sets', prompt: 'Which set does not belong?', voice: ['line/md-not-belong'], speak: 'Which set does not belong?',
      choices: all.map(([label]) => ({ value: label, label })), answer: odd[0],
      hint: `Three of these are the same equal groups: ${a} groups of ${b}. Find the value of each one.`,
      explain: `<ul class="worked">${all.map(([label, v]) => `<li>${label} ${label === String(v) ? '' : `= ${v}`}${label === odd[0] ? ' ← different!' : ''}</li>`).join('')}</ul>So <b>${odd[0]}</b> does not belong.`,
    };
  }

  // "Which of these sentences are correct?" (the book's Math Journal), one sentence at a time.
  function mdQTrueFalse(level) {
    const a = rand(2, level >= 3 ? 7 : 6);
    let b; do { b = rand(2, level >= 3 ? 8 : 6); } while (b === a);
    const tot = a * b, e = pick(MD_THINGS).e;
    const forms = [
      () => ({ s: `${a} × ${b} = ${mdSum(b, a)}`, ok: true, why: `${a} × ${b} means ${a} groups of ${b}, so ${b} is added ${a} times.` }),
      () => ({ s: `${a} × ${b} = ${mdSum(b, b)}`, ok: false, why: `${a} × ${b} means ${a} groups of ${b}, so ${b} is added <b>${a}</b> times, not ${b} times: ${mdSum(b, a)} = ${tot}.` }),
      () => ({ s: `${a} × ${b} has the same answer as ${a}${b}`, ok: false, why: `${a} × ${b} = ${tot}, not ${a}${b}. Multiplying does not put the digits side by side!` }),
      () => ({ s: `${a} × ${b} = ${b} × ${a}`, ok: true, why: `Both are ${tot}. The order you multiply does not change the answer.` }),
      () => ({ s: `${a} × ${b} = ${a} + ${b}`, ok: false, why: `${a} + ${b} = ${a + b}, but ${a} × ${b} = ${mdSum(b, a)} = ${tot}.` }),
      () => ({ s: `${a} × 1 = ${a}`, ok: true, why: 'Any number multiplied by 1 is the number itself.' }),
      () => ({ s: `${a} × 0 = ${a}`, ok: false, why: `Any number multiplied by 0 is 0. ${a} × 0 = 0.` }),
      () => ({ s: `${tot} ÷ ${b} = ${a}`, ok: true, why: `${mdChain(tot, b, a)} = 0. Groups of ${b} are subtracted ${a} times, so ${tot} ÷ ${b} = ${a}.` }),
      () => { const w = a + pick([1, -1]); return { s: `${tot} ÷ ${b} = ${w}`, ok: false, why: `${mdChain(tot, b, a)} = 0. Groups of ${b} are subtracted <b>${a}</b> times, so ${tot} ÷ ${b} = ${a}.` }; },
      () => { const c = Math.random() < 0.5 ? b : b > 2 ? b - 1 : b + 1; return { pic: mdGroups(a, c, e), s: `The picture shows ${a} × ${b}.`, ok: c === b, why: `The picture shows ${a} groups of ${c}. That is ${a} × ${c}${c === b ? '' : `, not ${a} × ${b}`}.` }; },
    ];
    const f = pick(forms)();
    return {
      kind: 'steps', guided: false, prompt: 'Is this sentence correct?',
      steps: [{ text: `Is it correct?${choiceBtns(['✔ Correct', '✖ Not correct'])}`, blanks: [], choice: f.ok ? 0 : 1,
        voice: ['line/md-correct'], speak: `${f.s.replace(/×/g, 'times').replace(/÷/g, 'divided by')} Is this sentence correct?` }],
      board: () => `<div class="md-sentence">${f.s}</div>${f.pic || ''}`,
      explain: `${f.ok ? '✔ Correct!' : '✖ Not correct.'} ${f.why}`,
    };
  }

  function mdQStory(level) {
    const st = mdStory(level, pick(['mul', 'mul', 'share', 'group']));
    const pic = level <= 2 || Math.random() < 0.5;
    return {
      kind: 'steps', guided: false, prompt: 'Write a multiplication or division sentence. Then solve.',
      steps: mdStorySteps(st, false), board: () => `${mdStoryHTML(st.text, st.q)}${pic ? mdStoryPic(st) : ''}`, explain: mdStoryWorked(st),
    };
  }

  // Each level works through its kinds of questions before repeating them.
  const MD_KINDS = {
    1: ['groups', 'share', 'array', 'subtract', 'story', 'zeroOne'],
    2: ['groupsPic', 'array', 'named', 'zeroOne', 'share', 'group', 'repSub', 'arrayDiv', 'notBelong', 'trueFalse', 'story'],
    3: ['story', 'story', 'story', 'story', 'repSub', 'trueFalse', 'trueFalse', 'notBelong', 'array', 'arrayDiv', 'groupsPic', 'named', 'share', 'group'],
  };
  const mdBags = {};
  function muldivQuestion(level) {
    const lv = Math.min(3, Math.max(1, level));
    if (!mdBags[lv] || !mdBags[lv].length) mdBags[lv] = lv === 1 ? [...MD_KINDS[1]] : shuffle(MD_KINDS[lv]);
    const kind = mdBags[lv].shift();
    if (lv === 1) return { groups: mdLessonGroups, share: mdLessonShare, array: mdLessonArray, subtract: mdLessonSubtract, story: mdLessonStory, zeroOne: mdLessonZeroOne }[kind]();
    return {
      groupsPic: mdQGroupsPic, array: mdQArray, named: mdQNamed, zeroOne: mdQZeroOne, share: (l) => mdQDivPic(l, 'share'), group: (l) => mdQDivPic(l, 'group'),
      repSub: mdQRepSub, arrayDiv: mdQArrayDiv, notBelong: mdQNotBelong, trueFalse: mdQTrueFalse, story: mdQStory,
    }[kind](lv);
  }

  // ----- Shared "steps" player -----
  function stepsBody(q) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((k) =>
      `<button class="pad-key" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('');
    return `
      <div class="play split steps">
        <div class="q-card">
          <p class="prompt">${q.prompt} ${canSpeak ? '<button class="say" id="sayBtn" aria-label="Read it to me">🔊</button>' : ''}</p>
          ${q.guided ? '<div class="learn-chip">📘 Learn it step by step</div>' : ''}
          <div id="board"></div>
        </div>
        <div class="register-side">
          <div id="stepList" class="step-list"></div>
          <div class="keypad">${keys}<button class="pad-key give" id="checkBtn">Check ✔</button></div>
        </div>
      </div>`;
  }

  function wireSteps() {
    const q = R.q;
    Object.assign(R, { stepIdx: 0, stepTries: 0, miss: false, vals: {}, active: null, dealt: 0 });
    const step = () => q.steps[R.stepIdx];
    const allBlanks = () => q.steps.slice(0, R.stepIdx + 1).flatMap((s) => s.blanks);
    const lenOf = (id) => { const b = allBlanks().find((x) => x.id === id); return b && b.ans != null ? String(b.ans).length : (b && b.len) || 1; };

    const paint = () => {
      const cur = new Set(step() ? step().blanks.map((b) => b.id) : []);
      screen.querySelectorAll('.bx').forEach((el) => {
        const id = el.dataset.b;
        el.textContent = R.vals[id] || '';
        el.classList.toggle('on', id === R.active);
        el.disabled = R.locked || !cur.has(id);
        el.classList.toggle('done', !cur.has(id));
        el.onclick = () => { if (!el.disabled) { R.active = id; sfx.tap(); paint(); } };
      });
      const s = step(), idle = !!(s && (s.tap || s.deal || s.choice != null));
      screen.querySelector('.keypad').classList.toggle('idle', idle || R.locked);
    };
    const render = () => {
      $('#board').innerHTML = q.board(R.stepIdx);
      const shown = q.guided ? q.steps.slice(0, R.stepIdx + 1) : [step()];
      $('#stepList').innerHTML = shown.map((s, i) => `<div class="step ${q.guided && i < R.stepIdx ? 'step-done' : 'step-now'}">${q.guided ? `<span class="step-num">${i < R.stepIdx ? '✔' : i + 1}</span>` : ''}<div>${s.text}</div></div>`).join('');
      const first = step() && step().blanks.find((b) => !R.vals[b.id]);
      R.active = first ? first.id : null;
      // Finished yes/no steps keep showing the right answer.
      screen.querySelectorAll('#stepList .step').forEach((el, i) => {
        const s = shown[i];
        el.querySelectorAll('.step-choice').forEach((btn) => {
          if (i < shown.length - 1 || s !== step()) { btn.disabled = true; btn.classList.toggle('picked', +btn.dataset.c === s.choice); return; }
          btn.onclick = () => {
            if (R.locked) return;
            sfx.tap();
            if (+btn.dataset.c === s.choice) { btn.classList.add('picked'); sfx.coin(); toast(pick(['✔ Yes!', '✔ Great!', '✔ Right!'])); nextStep(); } else { btn.classList.add('nope'); missed([]); }
          };
        });
      });
      screen.querySelectorAll('#board .tap-bill').forEach((btn) => {
        btn.onclick = () => {
          if (R.locked || !step() || !step().tap) return;
          if (btn.dataset.p === step().tap) { btn.classList.add('break'); sfx.coin(); toast('✔ Traded!'); R.locked = true; setTimeout(() => { R.locked = false; nextStep(); }, 450); } else { sfx.tap(); missed([]); }
        };
      });
      wireDeal();
      paint();
      const now = screen.querySelector('.step-now');
      if (now && q.guided) now.scrollIntoView({ block: 'nearest' });
    };
    // Sharing: each tap of Share puts one more in every group.
    const wireDeal = () => {
      const btn = $('#board .deal-btn');
      if (!btn) return;
      btn.onclick = () => {
        const s = step();
        if (R.locked || !s || !s.deal) return;
        R.dealt++; sfx.coin();
        $('#board').innerHTML = q.board(R.stepIdx);
        if (R.dealt < s.deal) { wireDeal(); return; }
        R.locked = true; paint(); toast('✔ All shared!');
        setTimeout(() => { R.locked = false; nextStep(); }, 800);
      };
    };
    const type = (k) => {
      if (R.locked || !R.active) return;
      const v = R.vals[R.active] || '';
      if (k === '⌫') R.vals[R.active] = v.slice(0, -1);
      else if (v.length < lenOf(R.active)) {
        R.vals[R.active] = v + k;
        if (R.vals[R.active].length >= lenOf(R.active)) {
          const next = step().blanks.find((b) => !R.vals[b.id] && b.id !== R.active);
          if (next) R.active = next.id;
        }
      }
      sfx.tap(); paint();
    };
    const finish = (ok) => {
      R.locked = true; paint();
      screen.querySelectorAll('.pad-key').forEach((b) => { b.disabled = true; });
      if (ok) { R.attempts = R.miss ? 1 : 0; onCorrect(); return; }
      if (!R.test) recordResult(R.id, false);
      showFeedback('reveal', `<div class="fb-title">Here's how to solve it 💡</div><div class="fb-body">${q.explain}</div>`);
    };
    const nextStep = () => {
      $('#fb').hidden = true;
      R.stepIdx++; R.stepTries = 0;
      if (R.stepIdx >= q.steps.length) return finish(true);
      render();
      if (S.autoRead || q.guided) say(step().voice, [[step().speak]]);
    };
    const check = () => {
      if (R.locked) return;
      if (step().tap) return toast('Tap a bill on the chart to regroup it!');
      if (step().deal) return toast('Tap Share to share them out!');
      if (step().choice != null) return toast('Tap an answer first!');
      const graded = step().blanks.filter((b) => b.ans != null);
      if (graded.some((b) => !R.vals[b.id] && !b.zeroOk)) return toast('Fill in every box first!');
      // In an addition sentence the two parts can go in either order (213 + 78 or 78 + 213).
      const pair = step().anyOrder && step().anyOrder.map((id) => graded.find((b) => b.id === id));
      const swapped = pair && +R.vals[pair[0].id] === pair[1].ans && +R.vals[pair[1].id] === pair[0].ans;
      const wrong = graded.filter((b) => !(swapped && step().anyOrder.includes(b.id)) && +(R.vals[b.id] || 0) !== b.ans);
      screen.querySelectorAll('.bx.bad').forEach((el) => el.classList.remove('bad'));
      if (!wrong.length) {
        sfx.coin();
        if (q.guided && R.stepIdx < q.steps.length - 1) toast(pick(['✔ Yes!', '✔ Great!', '✔ Right!']));
        return nextStep();
      }
      missed(wrong);
    };
    // A wrong answer on this step: the first miss gets a hint, the second shows the step (guided) or the solution.
    const missed = (wrong) => {
      const graded = step().blanks.filter((b) => b.ans != null);
      R.miss = true; R.stepTries++;
      sfx.bad();
      const card = screen.querySelector('.play');
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      // A true/false question on your own gets one try.
      if (R.stepTries === 1 && (q.guided || step().choice == null)) {
        if (q.guided) wrong.forEach((b) => { const el = screen.querySelector(`.bx[data-b="${b.id}"]`); if (el) el.classList.add('bad'); });
        const tip = q.guided ? step().hint : 'Not quite. Check your work again.';
        showFeedback('hint', `<div class="fb-title">${q.guided ? pick(['Almost! Here is a tip:', 'Not quite. Think about it like this:']) : 'Not quite!'}</div><div class="fb-body">${tip}</div>`, false);
        return;
      }
      graded.forEach((b) => { R.vals[b.id] = String(b.ans); });
      if (q.guided) {
        R.active = null; R.locked = true; paint(); R.locked = false;
        screen.querySelectorAll('.step-now .step-choice').forEach((el) => { el.disabled = true; el.classList.toggle('picked', +el.dataset.c === step().choice); });
        screen.querySelectorAll('#board .tap-bill').forEach((el) => { el.disabled = true; });
        showFeedback('hint', `<div class="fb-title">Here's that step 💡</div><div class="fb-body">${step().reveal}</div>`, false);
        const fb = $('#fb'), btn = document.createElement('button');
        btn.className = 'btn primary big'; btn.textContent = 'Got it ➜';
        btn.onclick = () => { sfx.tap(); nextStep(); };
        fb.appendChild(btn); btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      finish(false);
    };

    screen.querySelectorAll('.pad-key[data-k]').forEach((b) => { b.onclick = () => type(b.dataset.k); });
    $('#checkBtn').onclick = check;
    R.keyHandler = (e) => {
      if (/^\d$/.test(e.key)) type(e.key);
      else if (e.key === 'Backspace') type('⌫');
      else if (e.key === 'Enter') check();
    };
    if (canSpeak) $('#sayBtn').onclick = () => { const s = step() || q.steps[q.steps.length - 1]; say(s.voice, [[s.speak]]); };
    render();
    if (S.autoRead || q.guided) say(step().voice, [[step().speak]]);
  }

  // ---------- Shop & boutique ----------
  let shopTab = 'fashion';
  // Re-render a screen without jumping back to the top.
  function rerenderKeepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }

  function renderShop() {
    const tabs = [...MERCH_CATS, { id: 'decor', name: 'Decorations', e: '🪴' }, { id: 'walls', name: 'Walls & shelves', e: '🎨' }];
    const buyBtn = (kind, id, cost) => `<button class="btn buy" data-kind="${kind}" data-id="${id}" ${S.coins < cost ? 'disabled' : ''}>🪙 ${cost}</button>`;
    let grid, note;
    if (shopTab === 'decor') {
      note = 'Decorations make your boutique pretty. They are not for sale.';
      grid = DECOR.map((d) => {
        const own = S.owned.includes(d.id);
        return `<div class="shop-item ${own ? 'owned' : ''}"><span class="shop-emoji">${d.e}</span><span class="shop-name">${d.name}</span>
          ${own ? '<span class="owned-chip">✔ Yours</span>' : buyBtn('decor', d.id, d.cost)}</div>`;
      }).join('');
    } else if (shopTab === 'walls') {
      note = 'More shelves means more things to sell!';
      const shelf = S.shelfCount < MAX_SHELVES
        ? `<div class="shop-item"><span class="shop-emoji">🗄️</span><span class="shop-name">Extra shelf</span><small class="sells">+${SLOTS_PER_SHELF} spots · you have ${S.shelfCount}</small>${buyBtn('shelf', 'shelf', shelfCost())}</div>`
        : `<div class="shop-item owned"><span class="shop-emoji">🗄️</span><span class="shop-name">Shelves</span><span class="owned-chip">✔ All ${MAX_SHELVES}!</span></div>`;
      grid = shelf + WALLS.filter((w) => w.cost > 0).map((w) => {
        const own = S.walls.includes(w.id);
        return `<div class="shop-item ${own ? 'owned' : ''}"><span class="swatch wall-${w.id}"></span><span class="shop-name">${w.name} walls</span>
          ${own ? '<span class="owned-chip">✔ Yours</span>' : buyBtn('wall', w.id, w.cost)}</div>`;
      }).join('');
    } else {
      note = 'Buy things for your stockroom, put them on your shelves, then sell them for more coins!';
      grid = MERCH.filter((m) => m.cat === shopTab).map((m) => `<div class="shop-item">
          ${S.inv[m.id] ? `<span class="have-chip">You have ${S.inv[m.id]}</span>` : ''}
          <span class="shop-emoji">${m.e}</span><span class="shop-name">${m.name}</span>
          <small class="sells">Sells for 🪙 ${sellValue(m)}</small>
          ${buyBtn('merch', m.id, m.cost)}</div>`).join('');
    }
    setScreen(`
      <section class="shop">
        <div class="guide">${avatar('lg')}<p class="bubble">You have <b>🪙 ${S.coins}</b> Sparkle Coins. What will you buy?</p></div>
        <div class="shop-tabs" role="tablist">${tabs.map((t) => `<button class="shop-tab ${t.id === shopTab ? 'on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${t.id === shopTab}"><span>${t.e}</span>${t.name}</button>`).join('')}</div>
        <p class="subtle shop-note">${note}</p>
        <div class="shop-grid">${grid}</div>
        <button class="btn primary big center" id="roomBtn">🏠 Go to my boutique</button>
      </section>`, { title: 'Sparkle Shop' });
    screen.querySelectorAll('.shop-tab').forEach((b) => { b.onclick = () => { sfx.tap(); shopTab = b.dataset.tab; renderShop(); }; });
    screen.querySelectorAll('.buy').forEach((b) => {
      b.onclick = () => {
        const { kind, id } = b.dataset;
        const it = kind === 'wall' ? WALLS.find((x) => x.id === id) : kind === 'decor' ? DECOR.find((x) => x.id === id)
          : kind === 'merch' ? MERCH_BY_ID[id] : { name: 'Extra shelf', e: '🗄️', cost: shelfCost() };
        if (S.coins < it.cost) return;
        S.coins -= it.cost;
        if (kind === 'wall') { S.walls.push(id); S.wall = id; }
        else if (kind === 'decor') S.owned.push(id);
        else if (kind === 'merch') S.inv[id] = (S.inv[id] || 0) + 1;
        else { S.shelfCount++; shelves(); }
        save(); sfx.coin();
        if (kind !== 'merch') confetti();
        toast(kind === 'merch' ? `${it.e} <b>${it.name}</b> is in your stockroom! Put it on a shelf to sell it.` : `You bought ${it.e || '🎨'} <b>${it.name}</b>!`);
        rerenderKeepScroll(renderShop);
      };
    });
    $('#roomBtn').onclick = renderRoom;
  }

  function renderRoom() {
    const owned = DECOR.filter((d) => S.owned.includes(d.id));
    const decor = owned.map((d) => `<button class="room-item" data-name="${d.name}" aria-label="${d.name}">${d.e}</button>`).join('');
    const slots = shelves(), stocked = stockedSlots().length;
    const rows = [];
    for (let r = 0; r < S.shelfCount; r++) {
      rows.push(`<div class="shelf">${slots.slice(r * SLOTS_PER_SHELF, (r + 1) * SLOTS_PER_SHELF).map((id, j) => {
        const i = r * SLOTS_PER_SHELF + j, m = id && MERCH_BY_ID[id];
        return m
          ? `<button class="slot full" data-slot="${i}" aria-label="${m.name}, tap to take it off the shelf"><span class="slot-emoji">${m.e}</span><span class="slot-tag">🪙 ${sellValue(m)}</span></button>`
          : `<button class="slot empty" data-slot="${i}" aria-label="Empty shelf spot">+</button>`;
      }).join('')}</div>`);
    }
    const stock = MERCH.filter((m) => inStockroom(m.id) > 0);
    const stockHTML = stock.length
      ? stock.map((m) => `<button class="stock-item" data-id="${m.id}" aria-label="${m.name}"><span>${m.e}</span>${inStockroom(m.id) > 1 ? `<b class="stock-count">×${inStockroom(m.id)}</b>` : ''}<small>${m.name}</small></button>`).join('')
      : '<p class="room-empty">Your stockroom is empty. Buy things in the 🛍️ Sparkle Shop, then put them on your shelves to sell!</p>';
    const walls = WALLS.filter((w) => S.walls.includes(w.id)).map((w) =>
      `<button class="wall-pick ${S.wall === w.id ? 'on' : ''}" data-id="${w.id}"><span class="swatch wall-${w.id}"></span>${w.name}</button>`).join('');
    const lv = levelOf('sell');
    setScreen(`
      <section class="room-wrap">
        <div class="room wall-${S.wall}">
          <div class="room-sign">${avatar('sm')}${escapeHTML(S.name || 'My')}${S.name ? "'s" : ''} Boutique</div>
          ${decor ? `<div class="room-items">${decor}</div>` : ''}
          <div class="shelves">${rows.join('')}</div>
          <div class="room-floor"></div>
        </div>
        <div class="open-row">
          <button class="btn primary big" id="openBtn" ${stocked ? '' : 'disabled'}>🛎️ Open for business!</button>
          <small>${stocked ? `${stocked} item${stocked === 1 ? '' : 's'} on your shelves · ${stars(lv)} ${GAMES.sell.levels[lv].label}` : 'Put items on your shelves to open your store.'}</small>
        </div>
        <h3 class="stock-title">📦 Stockroom</h3>
        <p class="subtle">Tap an item to put it on a shelf. Tap an item on a shelf to take it back off.</p>
        <div class="stockroom">${stockHTML}</div>
        <div class="wall-row">${walls}</div>
        <button class="btn ghost big center" id="shopBtn">🛍️ Go to the Sparkle Shop</button>
      </section>`, { title: 'My Boutique' });
    screen.querySelectorAll('.room-item').forEach((b) => {
      b.onclick = () => { b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce'); sfx.tap(); if (S.sound) speak(b.dataset.name); };
    });
    screen.querySelectorAll('.stock-item').forEach((b) => {
      b.onclick = () => {
        const free = shelves().indexOf(null);
        if (free < 0) return toast(S.shelfCount < MAX_SHELVES ? 'Your shelves are full! Buy another shelf in the Sparkle Shop.' : 'Your shelves are full! Sell some things first.');
        S.shelves[free] = b.dataset.id; save(); sfx.coin();
        rerenderKeepScroll(renderRoom);
      };
    });
    screen.querySelectorAll('.slot').forEach((b) => {
      b.onclick = () => {
        const i = +b.dataset.slot;
        if (!S.shelves[i]) return toast(stock.length ? 'Tap something in your stockroom to put it here.' : 'Buy things in the Sparkle Shop to fill your shelves!');
        S.shelves[i] = null; save(); sfx.tap();
        rerenderKeepScroll(renderRoom);
      };
    });
    screen.querySelectorAll('.wall-pick').forEach((b) => { b.onclick = () => { S.wall = b.dataset.id; save(); rerenderKeepScroll(renderRoom); }; });
    $('#openBtn').onclick = () => { sfx.fanfare(); startSelling(); };
    $('#shopBtn').onclick = renderShop;
  }

  // ---------- Open for Business: making change ----------
  const CUSTOMERS = [['👩', 'Mia'], ['👧', 'Ava'], ['👵', 'Grandma Rose'], ['👨', 'Mr. Lee'], ['🧒', 'Sam'], ['👦', 'Leo'],
    ['👩‍🦰', 'Ruby'], ['🧕', 'Amira'], ['👱‍♀️', 'Lily'], ['👩‍🦳', 'Mrs. Green'], ['🧑', 'Jordan'], ['👸', 'Princess Pearl'],
    ['👴', 'Grandpa Joe'], ['👩‍🦱', 'Zoe'], ['👨‍🦰', 'Mr. Fox'], ['👧🏽', 'Maya'], ['👦🏻', 'Ethan'], ['👩🏾', 'Nia'],
    ['🧑‍🍳', 'Chef Marco'], ['👮‍♀️', 'Officer Kim'], ['👩‍🚀', 'Astronaut Ally'], ['🧙', 'Wizard Wes'], ['🧚', 'Fairy Fern'], ['🤴', 'Prince Max'],
    ['👩‍🎨', 'Artist Ana'], ['👨‍🏫', 'Mr. Patel'], ['👩‍⚕️', 'Dr. Rivera'], ['🧑‍🎤', 'Rockstar Riley'], ['👱', 'Chloe'], ['👦🏾', 'Malik'],
    ['👧🏻', 'Emma'], ['👨‍🦳', 'Mr. Brown'], ['🧝‍♀️', 'Elf Ivy'], ['🦸‍♀️', 'Super Sadie'], ['🐻', 'Bear Buddy'], ['🐼', 'Panda Pip'],
    ['🦊', 'Foxy Finn'], ['🐰', 'Bunny Bea'], ['🐸', 'Frog Fred'], ['🐨', 'Koala Kai']];
  // What customers say: [text before the items, text after, voice key]. The price always comes last.
  const GREETINGS = {
    1: [["Hi! I'd like the", 'please.', 'line/sell-1'], ['Hello! Can I buy the', 'please?', 'line/sell-1b'], ["I'll take the", 'thank you!', 'line/sell-1c']],
    2: [["Hi! I'd like the", 'please.', 'line/sell-2'], ['Hello! Can I buy the', 'please?', 'line/sell-2b'], ["I'll take the", 'thank you!', 'line/sell-2c']],
  };

  // Jumps for counting up from the price to the money paid: to the next ten, the next hundred, then the rest.
  function countUpSteps(from, to) {
    const steps = [];
    let cur = from;
    const jump = (next) => { if (next > cur && next <= to) { steps.push([cur, next]); cur = next; } };
    if (cur % 10) jump(Math.ceil(cur / 10) * 10);
    if (cur % 100) jump(Math.ceil(cur / 100) * 100);
    jump(to);
    return steps;
  }
  const columnSub = (a, b) => `<div class="colsub"><div>${a}</div><div>− ${b}</div><div class="line">${a - b}</div></div>`;
  const CASH = { 20: 'c20', 50: 'c50', 100: 'c100', 500: 'c500', 1000: 'c1000' };
  const cashBill = (v) => `<span class="cash ${CASH[v] || 'c100'}"><span>${money(v)}</span></span>`;

  function changeQuestion(level) {
    let slots = stockedSlots();
    if (!slots.length) slots = [[pick(MERCH).id, -1]]; // nothing stocked (e.g. automated checks)
    const two = level >= 3 && slots.length >= 2 && Math.random() < 0.4;
    const items = shuffle(slots).slice(0, two ? 2 : 1).map(([id, slot]) => ({ m: MERCH_BY_ID[id], slot }));
    let prices, paid;
    if (two) {
      const a = rand(105, 450), b = rand(21, Math.min(399, 950 - a));
      prices = [a, b];
      paid = a + b < 500 ? pick([500, 1000]) : 1000;
    } else if (level <= 1) {
      paid = pick([20, 50, 50]);
      prices = [paid === 20 ? rand(11, 19) : rand(21, 49)];
    } else if (level === 2) {
      if (Math.random() < 0.45) { prices = [rand(12, 99)]; paid = 100; } else {
        prices = [rand(101, 899)];
        paid = Math.ceil(prices[0] / 100) * 100;
        if (paid === prices[0]) paid += 100;
      }
    } else {
      prices = [rand(101, 989)];
      paid = prices[0] < 500 ? pick([500, 1000]) : 1000;
    }
    const total = prices.reduce((x, y) => x + y, 0), answer = paid - total;
    const [ce, cname] = pick(CUSTOMERS);
    const steps = countUpSteps(total, paid);
    const jumps = `<div class="jumps">${steps.map(([a, b]) => `<span class="jump">${money(a)} → ${money(b)} <b>+${money(b - a)}</b></span>`).join('')}</div>`;
    const totalLine = two ? `First add: ${money(prices[0])} + ${money(prices[1])} = <b>${money(total)}</b>.<br>` : '';
    const wants = items.map((it) => `${it.m.e} <b>${it.m.name.toLowerCase()}</b>`).join(' and the ');
    const [before, after, vk] = pick(GREETINGS[two ? 2 : 1]);
    return {
      kind: 'change', items, prices, total, paid, answer, customer: [ce, cname],
      wantsHTML: `${before} ${wants}, ${after} Here's <b>${money(paid)}</b>.`,
      speak: `${before} ${items.map((it) => it.m.name).join(' and the ')}, ${after} Here's ${paid} dollars. How much change do I get?`,
      voice: [vk, `p/${paid}`],
      hintSteps: two
        ? `Two things! First add ${money(prices[0])} + ${money(prices[1])}. Then count up from your total to ${money(paid)}: to the next ten, then the next hundred, then to ${money(paid)}.`
        : `Count up from the price: ${[total, ...steps.map(([, b]) => b)].map(money).join(' → ')}. How much did you add in all?`,
      explain: `${totalLine}Count up from ${money(total)} to ${money(paid)}:${jumps}${steps.map(([a, b]) => b - a).join(' + ')} = <b>${money(answer)}</b> change.`,
      work: columnSub(paid, total),
    };
  }

  function changeBody(q) {
    const [ce, cname] = q.customer;
    const itemsHTML = q.items.map((it, i) => `<div class="sale-item"><span class="sale-emoji">${it.m.e}</span>${priceTag(q.prices[i])}</div>`)
      .join('<span class="sale-plus">+</span>');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((k) =>
      `<button class="pad-key" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('');
    return `
      <div class="play split sell">
        <div class="q-card">
          <div class="customer"><span class="cust-emoji" aria-label="${cname}">${ce}</span>
            <p class="bubble cust-bubble"><small>${cname}</small>${q.wantsHTML}${canSpeak ? ' <button class="say" id="sayBtn" aria-label="Read it to me">🔊</button>' : ''}</p></div>
          <div class="sale-row">
            <div class="sale-items">${itemsHTML}</div>
            <div class="paid"><small>${cname} pays</small>${cashBill(q.paid)}</div>
          </div>
        </div>
        <div class="register-side">
          <p class="prompt">How much change do you give back?</p>
          <div class="change-box"><span class="cb-display" id="cbDisplay">$<span id="cbDigits"></span><span class="cb-cursor">▌</span></span></div>
          <div class="keypad">${keys}<button class="pad-key give" id="giveBtn">Give change ✔</button></div>
        </div>
      </div>`;
  }

  // Take sold items off the shelves.
  function sellItems(q) {
    for (const it of q.items) {
      if (it.slot < 0 || S.shelves[it.slot] !== it.m.id) continue;
      S.shelves[it.slot] = null;
      S.inv[it.m.id] = Math.max(0, (S.inv[it.m.id] || 0) - 1);
      if (!S.inv[it.m.id]) delete S.inv[it.m.id];
    }
    save();
  }
  const saleValue = (q) => q.items.reduce((a, it) => a + sellValue(it.m), 0);
  const saleCost = (q) => q.items.reduce((a, it) => a + it.m.cost, 0);

  function wireChange() {
    const q = R.q;
    R.typed = '';
    const draw = () => { $('#cbDigits').textContent = R.typed; };
    const add = (k) => {
      if (R.locked) return;
      if (k === '⌫') R.typed = R.typed.slice(0, -1);
      else if (R.typed.length < 4) R.typed = (R.typed + k).replace(/^0+(?=\d)/, '');
      sfx.tap(); draw();
    };
    const give = () => {
      if (R.locked) return;
      if (!R.typed) return toast('Type the change on the keypad first!');
      const typed = +R.typed;
      if (typed === q.answer) {
        sellItems(q);
        q.payout = (first) => saleValue(q) + (first ? 2 : 0);
        lockChange(); onCorrect();
        return;
      }
      const dir = typed > q.answer ? 'That is too much change. 😮' : 'That is not enough change.';
      const revealed = onWrong(`${dir} ${q.hintSteps}`, {
        title: `Here's how to make change 💡`,
        body: `You gave ${money(typed)}. ${q.explain}${q.work}<br>🛍️ ${q.customer[1]} still bought it. You got your 🪙 ${saleCost(q)} back.`,
      });
      if (revealed) {
        sellItems(q);
        S.coins += saleCost(q); R.coins += saleCost(q); save();
        R.typed = String(q.answer); draw();
        lockChange();
      } else { R.typed = ''; draw(); }
    };
    screen.querySelectorAll('.pad-key[data-k]').forEach((b) => { b.onclick = () => add(b.dataset.k); });
    $('#giveBtn').onclick = give;
    R.keyHandler = (e) => {
      if (/^\d$/.test(e.key)) add(e.key);
      else if (e.key === 'Backspace') add('⌫');
      else if (e.key === 'Enter') give();
    };
    if (canSpeak) $('#sayBtn').onclick = () => say(q.voice, [[q.speak]]);
    if (S.autoRead) say(q.voice, [[q.speak]]);
  }

  function lockChange() {
    screen.querySelectorAll('.pad-key').forEach((b) => { b.disabled = true; });
    const cur = screen.querySelector('.cb-cursor');
    if (cur) cur.remove();
  }

  function startSelling() {
    const n = stockedSlots().length;
    if (!n) { toast('Put some items on your shelves first!'); return renderRoom(); }
    startRound('sell');
  }

  // ---------- Grown-ups ----------
  function renderParentGate() {
    const a = rand(6, 9), b = rand(6, 9);
    setScreen(`
      <section class="gate">
        <h2>🔒 Grown-ups only</h2>
        <p>What is ${a} × ${b}?</p>
        <input id="gateInput" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off">
        <button class="btn primary big" id="gateBtn">Enter</button>
      </section>`, { title: 'Grown-ups' });
    const check = () => {
      if (+$('#gateInput').value === a * b) renderParent();
      else { toast('Not quite, ask a grown-up!'); renderMall(); }
    };
    $('#gateBtn').onclick = check;
    $('#gateInput').onkeydown = (e) => { if (e.key === 'Enter') check(); };
  }

  function renderParent() {
    const rows = ALL_IDS.map((id) => {
      const g = GAMES[id], st = S.stats[id] || { right: 0, total: 0 };
      const pct = st.total ? Math.round((st.right / st.total) * 100) : null;
      const bar = pct === null ? '<span class="subtle">Not played yet</span>'
        : `<div class="bar"><span style="width:${pct}%" class="${pct >= 80 ? 'ok' : pct >= 60 ? 'mid' : 'low'}"></span></div><span class="pct">${pct}%</span>`;
      return `<tr>
        <td><b>${g.emoji} ${g.name}</b><br><small>${g.skill}</small></td>
        <td class="bar-cell">${bar}<small>${st.right}/${st.total} first try</small></td>
        <td><select data-id="${id}" aria-label="Level for ${g.name}">${Array.from({ length: maxLevel(id) }, (_, i) => i + 1).map((l) => `<option value="${l}" ${levelOf(id) === l ? 'selected' : ''}>${l}: ${levelInfo(id, l).label}</option>`).join('')}</select></td>
      </tr>`;
    }).join('');
    setScreen(`
      <section class="parent">
        <h2>Progress report</h2>
        <p class="subtle">App version ${APP_VERSION}</p>
        <p class="subtle">Accuracy counts only answers that were right on the first try. Each store levels up after 5 first-try answers in a row and steps back down after 3 misses in a row. You can also set the level yourself.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>Store</th><th>First-try accuracy</th><th>Level</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <h3>Spelling words</h3>
        <p class="subtle">One word per line. You can add a sentence after a <b>|</b> so the game can say it the way the teacher will, e.g. <code>light | Turn on the light, please.</code></p>
        <div class="word-scores">${spellWords().map((w) => { const st = S.spell[w.word.toLowerCase()]; return `<span class="word-chip ${!st ? '' : st.right === st.total ? 'ok' : st.right / st.total >= 0.5 ? 'mid' : 'low'}">${escapeHTML(w.word)} <small>${st ? `${st.right}/${st.total}` : '–'}</small></span>`; }).join('')}</div>
        <textarea id="wordList" rows="8" spellcheck="false">${escapeHTML(spellWords().map((w) => (w.sentence ? `${w.word} | ${w.sentence}` : w.word)).join('\n'))}</textarea>
        <div class="actions left">
          <button class="btn" id="saveWords">Save word list</button>
          <button class="btn ghost" id="defaultWords">Use this week's list</button>
        </div>
        <h3>Settings</h3>
        <label class="toggle"><input type="checkbox" id="optSound" ${S.sound ? 'checked' : ''}> Sound effects</label>
        ${canSpeak ? `<label class="toggle"><input type="checkbox" id="optRead" ${S.autoRead ? 'checked' : ''}> Read every question out loud automatically</label>` : ''}
        <label class="field">Player name <input id="optName" maxlength="16" value="${escapeHTML(S.name)}"></label>
        <div class="actions">
          <button class="btn primary" id="doneBtn">Save & back to the mall</button>
          <button class="btn danger" id="resetBtn">Reset all progress</button>
        </div>
      </section>`, { title: 'Grown-ups' });
    screen.querySelectorAll('select').forEach((s) => { s.onchange = () => { S.levels[s.dataset.id] = +s.value; S.streaks[s.dataset.id] = 0; save(); }; });
    $('#saveWords').onclick = () => {
      const list = $('#wordList').value.split('\n').map((line) => line.split('|')).map(([w, s]) => [(w || '').trim(), (s || '').trim()])
        .filter(([w]) => /^[a-zA-Z]+$/.test(w)).slice(0, 40);
      if (!list.length) return toast('Type at least one word (letters only).');
      S.spellList = list; save(); toast(`Saved ${list.length} spelling words.`); renderParent();
    };
    $('#defaultWords').onclick = () => { S.spellList = null; save(); renderParent(); };
    $('#optSound').onchange = (e) => { S.sound = e.target.checked; save(); };
    if (canSpeak) $('#optRead').onchange = (e) => { S.autoRead = e.target.checked; save(); };
    $('#doneBtn').onclick = () => { S.name = $('#optName').value.trim().slice(0, 16); save(); renderMall(); };
    $('#resetBtn').onclick = () => {
      if (!confirm('Erase all coins, purchases and progress?')) return;
      S = fresh(); save(); renderWelcome();
    };
  }

  // ---------- Boot ----------
  $('#homeBtn').onclick = () => { sfx.tap(); renderMall(); };
  $('#soundBtn').onclick = () => { S.sound = !S.sound; save(); if (S.sound) sfx.tap(); };
  $('#coinPill').onclick = () => renderShop();
  $('#avatarBtn').onclick = () => { sfx.tap(); renderRoom(); };

  // Loading screen: a tap also unlocks sound on iPad.
  const splash = $('#splash');
  const closeSplash = () => {
    if (splash.classList.contains('out')) return;
    audio(); if (S.sound) sfx.fanfare();
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 500);
  };
  splash.onclick = closeSplash;
  splash.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') closeSplash(); };
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ } }
  document.addEventListener('keydown', (e) => {
    if (!R || !R.q || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if ((R.q.kind === 'spell' && $('#bracelet')) || (R.q.kind === 'change' && $('#cbDigits')) || (R.q.kind === 'steps' && $('#checkBtn'))) R.keyHandler(e);
  });

  if (S.started || S.name) renderMall(); else renderWelcome();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
    // When a newer version takes over, reload right away if she's still on the loading screen.
    if (navigator.serviceWorker.controller) {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        if ($('#splash')) { reloading = true; location.reload(); } else toast('✨ The game was updated! Close and reopen it to see what\'s new.');
      });
    }
  }

  // Exposed for automated checks of the question generators.
  window.__PVB = { GAMES, words, price, MERCH_BY_ID, get round() { return R; } };
})();

// zener · seeing the hidden shape
// No build step, no network, no storage. Everything lives in this tab.
(function () {
  "use strict";

  const SYMBOLS = ["circle", "cross", "waves", "square", "star"];
  const LABEL = { circle: "circle", cross: "cross", waves: "wavy lines", square: "square", star: "star" };
  const DECK_SIZE = 25;
  const P = 1 / SYMBOLS.length;
  const EXPECTED = DECK_SIZE * P;
  const FORMAT = { app: "zener", format: 1, hash: "SHA-256", preimage: "symbol|timestamp|nonce" };

  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? Math.min(ms, 250) : ms));

  // ---------- symbols ----------
  function starPoints() {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 38 : 15.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push((50 + r * Math.cos(a)).toFixed(1) + "," + (53 + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }
  const wave = (y) => `M12 ${y} q9.5 -11 19 0 t19 0 t19 0 t19 0`;
  const SHAPES = {
    circle: '<circle cx="50" cy="50" r="33"/>',
    cross: '<path d="M50 14V86M14 50H86"/>',
    waves: `<path d="${wave(30)}"/><path d="${wave(50)}"/><path d="${wave(70)}"/>`,
    square: '<rect x="19" y="19" width="62" height="62"/>',
    star: `<polygon points="${starPoints()}" stroke-linejoin="round"/>`,
  };
  function symbolSVG(name) {
    return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" aria-hidden="true">${SHAPES[name]}</svg>`;
  }

  // ---------- crypto ----------
  const hasCrypto = !!(window.crypto && crypto.subtle && crypto.getRandomValues);
  function hex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  function nonce() {
    return hex(crypto.getRandomValues(new Uint8Array(16)));
  }
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return hex(new Uint8Array(buf));
  }
  const preimage = (symbol, timestamp, n) => `${symbol}|${timestamp}|${n}`;
  function randomBelow(n) {
    // rejection sampling so every index is equally likely
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }
  function shuffledDeck() {
    const deck = [];
    SYMBOLS.forEach((s) => { for (let i = 0; i < DECK_SIZE / SYMBOLS.length; i++) deck.push(s); });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = randomBelow(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // ---------- stats ----------
  function binomTail(k, n, p) {
    // P(X >= k)
    let total = 0;
    for (let x = k; x <= n; x++) {
      let c = 1;
      for (let i = 0; i < x; i++) c = (c * (n - i)) / (i + 1);
      total += c * Math.pow(p, x) * Math.pow(1 - p, n - x);
    }
    return Math.min(1, total);
  }
  const zScore = (hits, n) => (hits - n * P) / Math.sqrt(n * P * (1 - P));
  function oneIn(p) {
    if (p >= 0.5) return "about what luck gives";
    const n = 1 / p;
    return "luck does this about 1 time in " + (n < 100 ? n.toFixed(1) : Math.round(n).toLocaleString());
  }

  // ---------- the log (append-only) ----------
  let run;
  function addLog(type, data) {
    const entry = Object.freeze(Object.assign({ seq: run.log.length + 1, t: new Date().toISOString(), type }, data));
    run.log.push(entry);
    return entry;
  }

  async function verifyEntries(entries) {
    const seals = new Map(), guesses = new Map();
    let checked = 0, good = 0, hits = 0;
    const problems = [];
    let lastSeq = 0;
    for (const e of entries) {
      if (typeof e.seq !== "number" || e.seq <= lastSeq) problems.push(`entry ${e.seq} is out of order`);
      lastSeq = e.seq;
      if (e.type === "seal") seals.set(e.card, e);
      else if (e.type === "guess") guesses.set(e.card, e);
      else if (e.type === "reveal") {
        checked++;
        const seal = seals.get(e.card), guess = guesses.get(e.card);
        if (!seal) { problems.push(`card ${e.card} was revealed without a seal`); continue; }
        if (!guess) { problems.push(`card ${e.card} was revealed without a guess`); continue; }
        if (!(seal.seq < guess.seq && guess.seq < e.seq)) { problems.push(`card ${e.card} is out of order`); continue; }
        const h = await sha256(preimage(e.symbol, e.timestamp, e.nonce));
        if (h !== seal.hash) { problems.push(`card ${e.card} does not match its seal`); continue; }
        good++;
        if (guess.guess === e.symbol) hits++;
      }
    }
    return { checked, good, hits, problems };
  }
  function showVerify(el, v) {
    if (v.checked === 0) { el.textContent = "No revealed cards to check."; el.className = "verify bad"; return; }
    if (v.problems.length === 0) {
      el.textContent = `${v.good} of ${v.checked} seals check out. Every guess came after its seal. ${v.hits} hits.`;
      el.className = "verify ok";
    } else {
      el.textContent = `${v.good} of ${v.checked} seals check out. ${v.problems.slice(0, 3).join("; ")}.`;
      el.className = "verify bad";
    }
  }

  // ---------- console voice ----------
  const C_TAG = "color:#c9b37e;font-family:monospace";
  const C_DIM = "color:#8b877e;font-family:monospace";
  const C_HASH = "color:#e9e6df;font-family:monospace;font-size:1.05em";
  function consoleSeal(card, hash) {
    console.log(`%c⟡ zener%c  card ${String(card).padStart(2, "0")}/${DECK_SIZE} sealed\n%c${hash}`, C_TAG, C_DIM, C_HASH);
  }
  function consoleReveal(card, pre, hit) {
    console.log(`%c⟡ zener%c  card ${String(card).padStart(2, "0")} revealed · ${hit ? "hit" : "miss"}\n  sha256("${pre}")`, C_TAG, C_DIM);
  }

  // ---------- UI ----------
  const body = document.body;
  const picks = $("picks");
  const screen = $("screen");
  let mode = "classic";
  let busy = true;

  SYMBOLS.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pick";
    b.dataset.symbol = s;
    b.setAttribute("aria-label", LABEL[s]);
    b.innerHTML = `<span class="key">${i + 1}</span>${symbolSVG(s)}`;
    b.addEventListener("click", () => guess(s));
    picks.appendChild(b);
  });
  function setBusy(v) {
    busy = v;
    picks.querySelectorAll("button").forEach((b) => (b.disabled = v));
  }

  function setMode(m) {
    mode = m;
    body.dataset.mode = m;
    $("classic").hidden = m !== "classic";
    $("matrix").hidden = m !== "matrix";
    document.querySelectorAll(".mode-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    if (m === "matrix") screen.scrollTop = screen.scrollHeight;
  }
  document.querySelectorAll(".mode-btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= SYMBOLS.length && !busy && !body.classList.contains("done")) guess(SYMBOLS[n - 1]);
  });

  function updateTally() {
    const done = run.results.length;
    $("card-no").textContent = Math.min(done + 1, DECK_SIZE);
    $("hits").textContent = run.hits;
    $("expected").textContent = (done * P).toFixed(1);
  }

  function typeHash(el, hash) {
    if (reduceMotion || mode !== "matrix") { el.textContent = hash; return Promise.resolve(); }
    return new Promise((resolve) => {
      let i = 0;
      const step = () => {
        i = Math.min(hash.length, i + 3);
        el.textContent = hash.slice(0, i);
        screen.scrollTop = screen.scrollHeight;
        if (i < hash.length) setTimeout(step, 12); else resolve();
      };
      step();
    });
  }

  async function startRun() {
    run = { id: hex(crypto.getRandomValues(new Uint8Array(4))), deck: shuffledDeck(), i: 0, hits: 0, results: [], log: [], current: null };
    addLog("run", { run: run.id, cards: DECK_SIZE });
    body.classList.remove("done");
    $("results").hidden = true;
    screen.textContent = "";
    $("classic-hint").textContent = "The card is sealed. What is it?";
    console.log(`%c⟡ zener%c  new run ${run.id}. The signal is in here. Sealed, though.`, C_TAG, C_DIM);
    updateTally();
    await nextCard();
  }

  async function nextCard() {
    if (run.i >= DECK_SIZE) return finish();
    const card = run.i + 1;
    const symbol = run.deck[run.i];
    const timestamp = new Date().toISOString();
    const n = nonce();
    const hash = await sha256(preimage(symbol, timestamp, n));
    run.current = { card, symbol, timestamp, nonce: n, hash };
    addLog("seal", { card, hash });
    consoleSeal(card, hash);

    screen.querySelectorAll(".row.current").forEach((r) => r.classList.remove("current"));
    const row = document.createElement("div");
    row.className = "row current";
    row.innerHTML = `<span class="seq">${String(card).padStart(2, "0")}</span><span class="hash"></span>`;
    screen.appendChild(row);
    await typeHash(row.querySelector(".hash"), hash);

    $("classic-hint").textContent = "The card is sealed. What is it?";
    updateTally();
    setBusy(false);
  }

  async function guess(g) {
    if (busy || !run || !run.current) return;
    setBusy(true);
    const c = run.current;
    addLog("guess", { card: c.card, guess: g, mode });
    addLog("reveal", { card: c.card, symbol: c.symbol, timestamp: c.timestamp, nonce: c.nonce });
    const hit = g === c.symbol;
    if (hit) run.hits++;
    run.results.push({ card: c.card, guess: g, actual: c.symbol, hit });
    run.current = null;
    run.i++;
    consoleReveal(c.card, preimage(c.symbol, c.timestamp, c.nonce), hit);
    updateTally();

    // matrix line
    const out = document.createElement("div");
    out.className = "out" + (hit ? " hit" : "");
    out.textContent = hit ? `⟶ ${LABEL[c.symbol]} · hit` : `⟶ ${LABEL[c.symbol]} · you said ${LABEL[g]}`;
    screen.appendChild(out);
    screen.scrollTop = screen.scrollHeight;

    if (mode === "classic") {
      const front = $("card-front");
      front.innerHTML = symbolSVG(c.symbol) + `<span class="verdict">${hit ? "HIT" : "MISS"}</span>`;
      front.classList.toggle("hit", hit);
      $("card").classList.add("flipped");
      $("classic-hint").textContent = hit ? `Hit. It was the ${LABEL[c.symbol]}.` : `You said ${LABEL[g]}. It was the ${LABEL[c.symbol]}.`;
      await wait(1300);
      $("card").classList.remove("flipped");
      await wait(600);
      front.innerHTML = "";
      front.classList.remove("hit");
    } else {
      await wait(650);
    }
    await nextCard();
  }

  async function finish() {
    setBusy(true);
    addLog("end", { hits: run.hits });
    const z = zScore(run.hits, DECK_SIZE);
    const p = binomTail(run.hits, DECK_SIZE, P);
    $("r-hits").textContent = run.hits;
    $("r-z").textContent = (z >= 0 ? "+" : "") + z.toFixed(2);
    $("r-p").textContent = `${run.hits} or more hits: p = ${p < 0.0001 ? p.toExponential(1) : p.toFixed(4)}, ${oneIn(p)}.`;
    const strip = $("r-strip");
    strip.textContent = "";
    run.results.forEach((r) => {
      const li = document.createElement("li");
      li.className = r.hit ? "hit" : "";
      li.title = `card ${r.card}: was ${LABEL[r.actual]}, you said ${LABEL[r.guess]}`;
      li.innerHTML = symbolSVG(r.actual);
      strip.appendChild(li);
    });
    body.classList.add("done");
    $("results").hidden = false;
    console.log(`%c⟡ zener%c  run ${run.id} done · ${run.hits}/${DECK_SIZE} · z ${z.toFixed(2)} · p ${p.toFixed(4)}`, C_TAG, C_DIM);
    showVerify($("r-verify"), await verifyEntries(run.log));
  }

  $("btn-new").addEventListener("click", () => startRun());
  $("btn-export").addEventListener("click", () => {
    const data = Object.assign({}, FORMAT, { run: run.id, entries: run.log });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `zener-${run.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("log-file").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    const el = $("file-verify");
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || data.app !== "zener" || !Array.isArray(data.entries)) throw new Error("not a zener log");
      showVerify(el, await verifyEntries(data.entries));
    } catch (err) {
      el.textContent = "That file isn't a zener log I can read.";
      el.className = "verify bad";
    }
  });

  // for the curious, in the console: await zener.sha256("star|2026-...|nonce")
  window.zener = { sha256 };

  if (!hasCrypto) {
    $("classic-hint").textContent = "This browser can't seal cards here. Open the page over https or from localhost.";
    setBusy(true);
    return;
  }
  setMode("classic");
  startRun();
})();

// Pandesal sa Umaga: the career. ECON table, the 5:00→6:00 clock and sky, prices, the day summary and the save.
window.CAREER = (() => {
  const ECON = {
    START_MONEY: 300, BAG_COST: 20, WARM: 30, TIP: 5, COLD: 15,   // tip: per order, if hung before 5:50
    WAVER: 35,                      // a walk-up buyer pays this for one warm bag (cold after sunrise: COLD)
    DAY_S: 132, LATE_S: 22,         // 5:00→6:00 in 132 s (2.2 s a minute); riding on to 6:10 is allowed (cold prices)
    TIP_BEFORE_S: 110,              // 5:50
    GENTLE_STOP_S: 99,              // gentle mode: the clock stops at 5:45, so nothing goes cold
    BASKET: 14, BIG_BASKET: 24,     // bags you can load
    CALL_R: 12, BELL_R: 25,         // call radius, and with the bell
    // shop. The bell was ₱250 in the plan, but ₱300 start money already covered it on day 0; at ₱500 a careful
    // player affords it after day 2 (target 4), the basket by day 4 and Purok 2 by day 6-7
    SHOP: { bell: 500, basket: 400, purok2: 600 },
  };
  const KEY = 'pandesal-v1';

  // ---------- save: { day, money, owned, gentle }; junk is cleaned on load ----------
  function clean(s) {
    s = s && typeof s === 'object' ? s : {};
    const day = Number.isInteger(s.day) && s.day >= 1 && s.day < 1e6 ? s.day : 1;
    const money = typeof s.money === 'number' && Number.isFinite(s.money) && Math.abs(s.money) < 1e9 ? Math.round(s.money) : ECON.START_MONEY;
    const owned = {};
    if (s.owned && typeof s.owned === 'object' && !Array.isArray(s.owned)) for (const k of ['bell', 'basket', 'purok2']) if (s.owned[k] === true) owned[k] = true;
    return { day, money, owned, gentle: s.gentle === true };
  }
  function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return clean(null); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { /* private mode: play without saving */ } }
  let C = load();

  // ---------- clock ----------
  const hour = t => 5 + t / ECON.DAY_S;   // game hour (5.0 .. 6.17)
  const clockText = t => { const m = Math.floor(t / ECON.DAY_S * 60 + 1e-6), h = 5 + Math.floor(m / 60); return `${h}:${String(m % 60).padStart(2, '0')} AM`; };
  // sky: 5:00 navy, 5:30 indigo, 5:50 orange, 6:00 sunrise, 6:10 morning (re-keyed from Jeepney City's light table)
  const SKY = [[5, 0x14203f, 0.45], [5.5, 0x34306e, 0.7], [5 + 50 / 60, 0xf08a4b, 1.2], [6, 0xffc27a, 1.7], [6 + 10 / 60, 0xa8d8f0, 2.1]];
  function sky(t) {
    const h = hour(t); let k = 0; while (k < SKY.length - 2 && h > SKY[k + 1][0]) k++;
    const [h0, c0, i0] = SKY[k], [h1, c1, i1] = SKY[k + 1], u = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
    const col = new THREE.Color(c0).lerp(new THREE.Color(c1), u);
    return { col, i: i0 + (i1 - i0) * u, dark: Math.max(0, Math.min(1, (6 - h) * 4)) };   // dark fades out over the last 15 minutes
  }

  // ---------- prices ----------
  function pay(bags, t) {   // what an order pays when hung at time t
    if (t >= ECON.DAY_S) return { pay: bags * ECON.COLD, warm: false, tip: 0 };
    const tip = t < ECON.TIP_BEFORE_S ? ECON.TIP : 0;
    return { pay: bags * ECON.WARM + tip, warm: true, tip };
  }

  // ---------- shop ----------
  const cap = () => (C.owned.basket ? ECON.BIG_BASKET : ECON.BASKET);
  // buy an upgrade: 'ok', 'owned' or 'poor' (savings below the price: refused, nothing changes)
  function buy(k) {
    if (!(k in ECON.SHOP)) return 'bad';
    if (C.owned[k]) return 'owned';
    if (C.money < ECON.SHOP[k]) return 'poor';
    C.money -= ECON.SHOP[k]; C.owned[k] = true; save();
    return 'ok';
  }

  // ---------- the day ----------
  const D = { on: false, t: 0 };
  // the player chose how many bags to load (0..basket); each costs BAG_COST
  function startDay(orders, load) {
    const loaded = Math.max(0, Math.min(cap(), Math.round(load)));
    Object.assign(D, { on: true, t: 0, loaded, cost: loaded * ECON.BAG_COST, startMoney: C.money, warmBags: 0, coldBags: 0, warmPay: 0, coldPay: 0, tips: 0,
      waverBags: 0, waverPay: 0, sunrise: false, warned: false, gentle: C.gentle });
    C.money -= D.cost;
    return loaded;
  }
  function hung(o) {
    const p = pay(o.bags, D.t); o.pay = p.pay; o.warm = p.warm;
    if (p.warm) { D.warmBags += o.bags; D.warmPay += o.bags * ECON.WARM; D.tips += p.tip; } else { D.coldBags += o.bags; D.coldPay += p.pay; }
    C.money += p.pay;
    return p;
  }
  function sold(w) {   // a waver bought one bag
    const warm = D.t < ECON.DAY_S; w.pay = warm ? ECON.WAVER : ECON.COLD;
    D.waverBags++; D.waverPay += w.pay; C.money += w.pay;
    return { pay: w.pay, warm };
  }
  // back to the title mid-day: the day restarts, so the morning's money comes back
  function abortDay() { if (D.on) { C.money = D.startMoney; D.on = false; } }
  // ends the day: the summary numbers, then day+1 and save
  function endDay(left) {
    D.on = false;
    const refund = D.gentle ? left * ECON.BAG_COST : 0;   // gentle mode: the panaderya takes leftover bags back, so a day never loses money
    C.money += refund;
    const income = D.warmPay + D.tips + D.coldPay + D.waverPay + refund;
    const S = { day: C.day, loaded: D.loaded, warmBags: D.warmBags, coldBags: D.coldBags, waverBags: D.waverBags, leftBags: left, warmPay: D.warmPay, tips: D.tips, coldPay: D.coldPay,
      waverPay: D.waverPay, refund, cost: D.cost, income, net: income - D.cost, before: D.startMoney, savings: C.money, time: D.t, gentle: D.gentle };
    C.day++; save();
    return S;
  }

  return { ECON, KEY, C: () => C, setC: c => { C = clean(c); }, clean, load, save, hour, clockText, sky, SKY, pay, D, startDay, abortDay, hung, sold, endDay, cap, buy };
})();

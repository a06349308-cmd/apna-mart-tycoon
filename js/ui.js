'use strict';
(() => {
const $ = id => document.getElementById(id);
const R = n => G.rupee(n);
const UI = G.ui = {$, open:null, billing:null};

UI.toast = (text, kind='') => {
  const d = document.createElement('div'); d.className = 'toast '+kind; d.textContent = text;
  $('toasts').appendChild(d);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  setTimeout(() => d.remove(), 3800);
};

let ac;
UI.beep = (freq=660, len=.09) => {
  if (!G.settings.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq; g.gain.setValueAtTime(.08, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime+len);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime+len);
  } catch(e) {}
};

UI.hud = () => {
  const S = G.state, h = Math.floor(S.time/60), m = Math.floor(S.time%60/10)*10;
  $('s-money').textContent = R(S.money);
  $('s-income').textContent = R(S.income);
  $('s-expense').textContent = R(S.expense);
  $('s-rep').textContent = '★ '+Math.round(S.rep);
  $('s-cust').textContent = `${G.customers.list.length} / ${S.todayServed}`;
  $('s-day').textContent = `Din ${S.day} · ${G.LEVELS[S.level].name}`;
  $('s-time').textContent = `${(h+11)%12+1}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;
  const next = G.LEVELS[S.level+1];
  $('goal').textContent = G.customers.queue.length && !S.cashier ? `🔔 ${G.customers.queue.length} grahak khade hain: counter ke peeche jaakar E dabao`
    : next ? `Lakshya: ${next.name}, ${R(next.cost)}` : `🏆 India ka sabse bada supermarket! Kul bikri ${R(S.lifetime)}`;
  const c = G.carry;
  $('carry').textContent = c ? `Haath mein: ${c.qty} × ${G.P[c.pid].name}` : '';
};

UI.show = (name, html) => {
  UI.open = name; $('modal-body').innerHTML = html; $('modal').classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
};
UI.close = () => {
  clearTimeout(UI.timer);
  UI.open = null; UI.billing = null; UI.bill = null; $('modal').classList.add('hidden');
};
const on = (sel, fn) => $('modal-body').querySelectorAll(sel).forEach(e => e.onclick = () => fn(e));

const tabs = cur => `<div class="tabs">${[['buy','🛒 Maal mangao'],['inventory','📦 Stock aur daam'],['upgrades','🏗️ Dukaan badhao']].map(([k,t]) => `<button data-tab="${k}" class="${k===cur?'on':''}">${t}</button>`).join('')}</div>`;
const bindTabs = () => on('[data-tab]', e => UI[e.dataset.tab]());
const row = (p, info, right) => `<div class="item"><span class="dot" style="background:${p.color}"></span><div class="info">${info}</div>${right}</div>`;
const shelfQty = pid => G.state.units.flatMap(u => u.slots).filter(s => s.pid===pid).reduce((a,s) => a+s.qty, 0);
const hasFridge = () => G.state.units.some(u => u.type==='fridge');

UI.buy = () => {
  const S = G.state;
  const list = G.PRODUCTS.map(p => {
    const locked = p.level > S.level ? `${G.LEVELS[p.level].name} par khulega` : p.cold && !hasFridge() ? 'Pehle fridge kharido' : '';
    return row(p, `<b>${p.name}</b> · ${p.hi}<small>Khareed ${R(p.cost)} · Bech ${R(S.prices[p.id])} · Munafa ${R(S.prices[p.id]-p.cost)} · Shelf ${shelfQty(p.id)} + godown ${S.godown[p.id]||0} + ${[...S.orders,...S.cartons].filter(o => o.pid===p.id).reduce((a,o) => a+o.n,0)} raaste mein</small>`,
      locked ? `<small>🔒 ${locked}</small>` : [5,20].map(n => `<button data-buy="${p.id}" data-n="${n}" ${S.money < p.cost*n ? 'disabled' : ''}>+${n} (${R(p.cost*n)})</button>`).join(''));
  }).join('');
  const broke = S.money < 100 && !S.loan;
  UI.show('buy', tabs('buy') + `<p>Truck aapka maal <b>dukaan ke peeche</b> utarega. Carton uthao (E), phir godown ya shelf mein rakho.</p>
    ${broke ? '<p><button class="primary" id="loan">Thok wale se ₹500 udhaar lo</button></p>' : ''}<div class="list">${list}</div>`);
  bindTabs();
  on('[data-buy]', e => { G.game.buy(e.dataset.buy, +e.dataset.n); UI.buy(); });
  on('#loan', () => { G.game.loan(); UI.buy(); });
};

UI.inventory = focus => {
  const S = G.state;
  const list = G.PRODUCTS.filter(p => p.level <= S.level && (!focus || p.id===focus)).map(p =>
    row(p, `<b>${p.name}</b><small>Shelf ${shelfQty(p.id)} · Godown ${S.godown[p.id]||0} · Khareed ${R(p.cost)} · MRP ${R(p.mrp)} · <span data-profit="${p.id}">Munafa ${R(S.prices[p.id]-p.cost)}</span></small>`,
      `<span>₹ <input type="number" min="1" max="${p.mrp*3}" value="${S.prices[p.id]}" data-price="${p.id}"></span>`)).join('');
  UI.show('inventory', tabs('inventory') + `<p>MRP se 10% zyada daam rakhoge to grahak naraaz honge.</p><div class="list">${list}</div>${focus?'<p><button id="all">Saara maal dikhao</button></p>':''}`);
  bindTabs(); on('#all', () => UI.inventory());
  $('modal-body').querySelectorAll('[data-price]').forEach(i => i.onchange = () => {
    G.game.setPrice(i.dataset.price, +i.value); i.value = S.prices[i.dataset.price];
    $('modal-body').querySelector(`[data-profit="${i.dataset.price}"]`).textContent = 'Munafa '+R(S.prices[i.dataset.price]-G.P[i.dataset.price].cost);
  });
};

UI.upgrades = () => {
  const list = G.game.upgrades().map(u => `<div class="item"><div class="info"><b>${u.name}</b><small>${u.desc}</small></div>
    <button data-up="${u.id}" class="good" ${u.done || u.blocked || G.state.money < u.cost ? 'disabled' : ''}>${u.done ? '✓ Ho gaya' : u.blocked || R(u.cost)}</button></div>`).join('');
  UI.show('upgrades', tabs('upgrades') + `<div class="list">${list}</div>`);
  bindTabs(); on('[data-up]', e => { G.game.upgrade(e.dataset.up); UI.upgrades(); });
};

UI.godown = () => {
  const S = G.state, ids = Object.keys(S.godown).filter(k => S.godown[k] > 0);
  UI.show('godown', `<h2>गोदाम · Godown</h2><div class="list">${ids.map(id => row(G.P[id], `<b>${G.P[id].name}</b><small>${S.godown[id]} rakhe hain${G.P[id].cold?' · fridge mein rakhna':''}</small>`, `<button class="primary" data-take="${id}">Uthao</button>`)).join('') || '<p>Godown khali hai. Pehle maal mangao.</p>'}</div><p><button id="gobuy">🛒 Maal mangao</button></p>`);
  on('[data-take]', e => { G.game.take(e.dataset.take); UI.close(); });
  on('#gobuy', () => UI.buy());
};

// ---------- Billing ----------
UI.startBill = c => {
  UI.billing = c;
  UI.bill = {scanned:c.items.map(() => false), total:c.items.reduce((a,i) => a+i.qty*i.price, 0), change:0};
  drawScan();
};
function drawScan(){
  const c = UI.billing, b = UI.bill, pos = G.state.pos;
  const sum = c.items.reduce((a,i,k) => a+(b.scanned[k]?i.qty*i.price:0), 0), all = b.scanned.every(Boolean);
  UI.show('bill', `<h2>🧾 ${c.name} ka bill</h2><div class="list">${c.items.map((i,k) => row(G.P[i.pid], `<b>${G.P[i.pid].name}</b><small>${i.qty} × ${R(i.price)}</small>`, b.scanned[k] ? `<b>${R(i.qty*i.price)} ✓</b>` : `<button data-scan="${k}">Scan karo</button>`)).join('')}</div>
    <div class="total">Total ${R(sum)}</div><div class="row">${pos && !all ? '<button id="scanall">Sab scan karo (POS)</button>' : ''}
    <button class="primary" id="pay" ${all?'':'disabled'}>${c.upi?'UPI':'Cash'} payment lo</button></div>`);
  b.stage = 'scan';
  on('[data-scan]', e => { b.scanned[+e.dataset.scan] = true; UI.beep(1200); drawScan(); });
  on('#scanall', () => { b.scanned.fill(true); UI.beep(1400); drawScan(); });
  on('#pay', () => c.upi ? drawUPI() : drawCash());
}
function drawCash(){
  const b = UI.bill, c = UI.billing;
  b.stage = 'cash';
  if (!b.given) b.given = [50,100,200,500,2000,5000].find(n => n >= b.total) || Math.ceil(b.total/500)*500;
  const due = b.given - b.total, pos = G.state.pos;
  UI.show('bill', `<h2>💵 Cash payment</h2><p>${c.name} ne <b>${R(b.total)}</b> ke bill ke liye <b>${R(b.given)}</b> diye.</p>
    <p>${pos ? `POS: <b>${R(due)}</b> wapas do` : 'Sahi chhutta gin kar do.'}</p><div class="total">Haath mein chhutta: ${R(b.change)}</div>
    <div class="row">${[500,200,100,50,20,10,5,2,1].map(n => `<button data-note="${n}">₹${n}</button>`).join('')}</div>
    <div class="row"><button id="clear">Mitao</button>${pos?'<button id="auto">Auto chhutta</button>':''}<button class="good" id="give">Chhutta do</button></div>`);
  on('[data-note]', e => { b.change += +e.dataset.note; drawCash(); });
  on('#clear', () => { b.change = 0; drawCash(); });
  on('#auto', () => { b.change = due; drawCash(); });
  on('#give', () => {
    if (b.change === due) finish('CASH');
    else { UI.beep(200,.25); UI.toast(b.change < due ? 'Bhaiya, chhutta kam hai!' : 'Chhutta zyada ho gaya. Dobara gino.', 'bad'); }
  });
}
function drawUPI(){
  const b = UI.bill, c = UI.billing;
  b.stage = 'upi';
  UI.show('bill', `<div style="text-align:center"><h2>📱 UPI payment (sirf game)</h2><p>APNA MART ko <b>${R(b.total)}</b> bhejo</p>
    <canvas id="qr" width="203" height="203"></canvas><p><small>Sirf game ki tasveer hai. Scan nahi hoga, asli paisa nahi lagega.</small></p><p id="upi-status">⏳ ${c.name} payment kar raha hai…</p>
    <button class="good" id="got" disabled>Confirm karke bill do</button></div>`);
  const x = $('qr').getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0,0,203,203); x.fillStyle = '#14213d';
  for (let i = 0; i < 29; i++) for (let j = 0; j < 29; j++) if (Math.random() < .45) x.fillRect(i*7,j*7,7,7);
  x.fillStyle = '#ff8c1a'; x.fillRect(70,84,63,35); x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText('GAME',101,106);
  UI.timer = setTimeout(() => {
    if (UI.billing !== c || b.stage !== 'upi') return;
    $('upi-status').textContent = `✅ ${R(b.total)} mil gaye`; $('got').disabled = false; UI.beep(880,.15);
  }, G.state.soundbox ? 900 : 2500);
  on('#got', () => finish('UPI'));
}
function finish(mode){
  const c = UI.billing, b = UI.bill;
  if (!G.game.completeSale(c)) return UI.close();
  UI.billing = null; b.stage = 'receipt';
  UI.show('bill', `<div class="receipt"><center><b>अपना मार्ट · APNA MART</b><br>Din ${G.state.day} · Bill #${G.state.served}</center><hr>
    <table>${c.items.map(i => `<tr><td>${G.P[i.pid].name} × ${i.qty}</td><td>${R(i.qty*i.price)}</td></tr>`).join('')}
    <tr><td><b>TOTAL</b></td><td><b>${R(b.total)}</b></td></tr><tr><td>Payment</td><td>${mode}</td></tr>
    ${mode==='CASH'?`<tr><td>Cash</td><td>${R(b.given)}</td></tr><tr><td>Chhutta</td><td>${R(b.change)}</td></tr>`:''}</table><hr><center>धन्यवाद! फिर आइए 🙏</center></div>
    <div class="row"><button class="primary" id="done">Theek hai</button></div>`);
  on('#done', UI.close);
}

UI.dayEnd = r => {
  UI.show('dayend', `<h2>🌙 Din ${r.day} khatam</h2><div class="list">
    <div class="item"><div class="info">Bikri</div><b>${R(r.income)}</b></div>
    <div class="item"><div class="info">Maal aur upgrade kharcha</div><b>${R(r.spent)}</b></div>
    <div class="item"><div class="info">Kiraya</div><b>${R(r.rent)}</b></div>
    <div class="item"><div class="info">Tankha</div><b>${R(r.wages)}</b></div>
    ${r.repaid?`<div class="item"><div class="info">Udhaar lautaya</div><b>${R(r.repaid)}</b></div>`:''}
    <div class="item"><div class="info">Grahak niptaye</div><b>${r.served}</b></div>
    <div class="item"><div class="info">Bacha paisa</div><b>${R(G.state.money)}</b></div></div>
    <div class="row"><button class="primary" id="next">Din ${G.state.day} ki dukaan kholo</button></div>`);
  on('#next', UI.close);
};
})();

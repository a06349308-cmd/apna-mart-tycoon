'use strict';
(() => {
const UI = G.ui, $ = UI.$, R = G.rupee;
const game = G.game = {running:false, paused:true};
let renderer, scene, camera, ray, center, target = null, held = null, last = 0, hudT = 0, saveT = 0, workT = 0, cashT = 0, workers = [];
G.carry = null;

// ---------- money, stock and prices ----------
const spend = n => { G.state.money -= n; G.state.expense += n; };
game.rep = d => G.state.rep = Math.max(0, Math.min(100, G.state.rep + d));
game.buy = (pid,n) => {
  const S = G.state, p = G.P[pid], cost = p.cost*n;
  if (p.level > S.level || S.money < cost || (p.cold && !S.units.some(u => u.type==='fridge'))) return false;
  spend(cost); S.orders.push({pid, n});
  UI.beep(520); UI.toast(`${n} × ${p.name} order ho gaya. Truck peeche laayega.`, 'good'); game.save(); return true;
};
game.loan = () => {
  const S = G.state; if (S.loan || S.money >= 100) return;
  S.loan = 550; S.money += 500; UI.toast('₹500 udhaar mil gaya. Raat ko ₹550 lautane honge.'); game.save();
};
game.setPrice = (pid,v) => {
  const S = G.state, p = G.P[pid];
  S.prices[pid] = Math.max(1, Math.min(p.mrp*3, Math.round(v)||p.mrp));
  S.units.forEach((u,i) => u.slots.forEach((s,k) => { if (s.pid===pid) G.world.refreshSlot(S,i,k); }));
  game.save();
};
const toGodown = (pid,n) => { G.state.godown[pid] = (G.state.godown[pid]||0)+n; };
game.lift = i => {
  const c = G.state.cartons[i]; if (!c) return;
  if (G.carry) { UI.toast('Haath bhare hain. Pehle godown mein rakho.', 'bad'); return; }
  G.state.cartons.splice(i,1); G.carry = {pid:c.pid, qty:c.n, box:true};
  G.city.cartons(); showHeld(); UI.beep(440); game.save();
};
const putAway = () => { toGodown(G.carry.pid, G.carry.qty); G.carry = null; showHeld(); UI.beep(600); UI.toast('Godown mein rakh diya', 'good'); game.save(); };
game.take = pid => {
  if (G.carry) toGodown(G.carry.pid, G.carry.qty);
  const n = Math.min(G.CAP, G.state.godown[pid]||0);
  G.carry = n ? {pid, qty:n} : null;
  if (n) { G.state.godown[pid] -= n; UI.beep(440); }
  showHeld();
};
function showHeld(){
  if (held) { camera.remove(held); held = null; }
  if (!G.carry) return;
  held = G.world.productMesh(G.carry.pid);
  held.position.set(.3,-.42,-.65); camera.add(held);
}
game.place = (u,k) => {
  const S = G.state, unit = S.units[u], s = unit.slots[k], c = G.carry; if (!c) return false;
  const p = G.P[c.pid];
  if (p.cold !== (unit.type==='fridge')) { UI.toast(p.cold ? `${p.name} fridge mein hi rakhna` : 'Fridge sirf doodh aur cold drink ke liye hai', 'bad'); return false; }
  if (s.pid !== c.pid && s.qty > 0) { UI.toast('Yahan dusra maal hai. Q dabakar hatao ya khali jagah chuno.', 'bad'); return false; }
  s.pid = c.pid;
  const n = Math.min(c.qty, G.CAP - s.qty);
  if (!n) { UI.toast('Yeh jagah full hai'); return false; }
  s.qty += n; c.qty -= n; if (!c.qty) G.carry = null;
  G.world.refreshSlot(S,u,k); showHeld(); UI.beep(700); game.save(); return true;
};
game.clearSlot = (u,k) => {
  const s = G.state.units[u].slots[k]; if (!s.pid) return;
  if (s.qty) toGodown(s.pid, s.qty);
  s.pid = null; s.qty = 0; G.world.refreshSlot(G.state,u,k); UI.toast('Godown mein wapas rakh diya'); game.save();
};
game.returnItems = c => { c.items.forEach(i => toGodown(i.pid, i.qty)); c.items = []; };
game.completeSale = c => {
  const S = G.state;
  if (c.state !== 'queue' || !c.items.length) return false;
  const total = c.items.reduce((a,i) => a+i.qty*i.price, 0);
  S.money += total; S.income += total; S.lifetime += total; S.served++; S.todayServed++;
  game.rep(S.soundbox ? .8 : .6); c.state = 'paid';
  G.customers.leave(c, 'Dhanyavaad! 🙏');
  UI.beep(990,.2); UI.toast(`+${R(total)} ${c.name} se`, 'good'); game.save(); return true;
};

// ---------- upgrades ----------
const newUnit = type => ({type, slots:Array.from({length:6}, () => ({pid:null, qty:0}))});
game.upgrades = () => {
  const S = G.state, L = G.LEVELS[S.level], next = G.LEVELS[S.level+1];
  const full = S.units.length >= L.units ? 'Pehle dukaan badhao' : '';
  const shelves = S.units.filter(u => u.type==='shelf').length, fridges = S.units.length - shelves;
  return [
    {id:'shelf', name:`Naya shelf (${shelves} hain)`, desc:`6 aur cheezon ki jagah. ${S.units.length}/${L.units} units bhare.`, cost:600+(shelves-2)*350, blocked:full},
    {id:'fridge', name:`Fridge (${fridges} hain)`, desc:'Amul, Mother Dairy, Coca-Cola aur Pepsi becho.', cost:1500+fridges*1200, blocked:full},
    next ? {id:'expand', name:`${next.name} banao`, desc:`Badi jagah, zyada maal. Kiraya ${R(next.rent)}/din. ★ ${S.level*15+25} chahiye.`, cost:next.cost, blocked:S.rep < S.level*15+25 ? `★ ${S.level*15+25} chahiye` : ''}
         : {id:'expand', name:'India ka sabse bada supermarket', desc:'Aap top par pahunch gaye!', cost:0, done:true},
    {id:'decor', name:'Tyohaar ki sajawat', desc:'Rangoli, diye aur lights. +8 rating.', cost:900, done:S.decor},
    {id:'soundbox', name:'UPI soundbox', desc:'UPI jaldi confirm hoga, UPI wale grahak badhenge.', cost:1200, done:S.soundbox},
    {id:'pos', name:'Billing machine: POS + scanner', desc:'Ek saath scan, auto chhutta, tez cashier.', cost:4000, done:S.pos},
    {id:'cashier', name:'Cashier rakho', desc:`Grahak ka bill woh banayega. Tankha ${R(G.WAGE.cashier)}/din.`, cost:2000, done:S.cashier},
    {id:'stocker', name:`Chhotu rakho (${S.stocker}/3)`, desc:`Carton utarega aur shelf bharega. Tankha ${R(G.WAGE.stocker)}/din.`, cost:1500+S.stocker*1500, done:S.stocker>=3}
  ];
};
game.upgrade = id => {
  const S = G.state, u = game.upgrades().find(x => x.id===id);
  if (!u || u.done || u.blocked || S.money < u.cost) return false;
  spend(u.cost);
  if (id==='shelf' || id==='fridge') S.units.push(newUnit(id));
  else if (id==='expand') {
    G.customers.list.forEach(game.returnItems); G.customers.clear(); S.level++;
  }
  else if (id==='stocker') S.stocker++;
  else { S[id] = true; if (id==='decor') game.rep(8); }
  rebuild(); UI.beep(880,.3); UI.toast(`${u.name}: ho gaya!`, 'good'); game.save(); return true;
};
function rebuild(){
  // customers keep shopping: unit numbers never change when units are added
  G.world.rebuild(G.state); G.customers.buildGrid();
  G.customers.list.forEach(c => { c.spot = -1; });
  if (G.player.x !== 0 || G.player.z > 0) G.player.reset();
  workers.forEach(w => scene.remove(w.g)); workers = [];
  const ct = G.world.counter;
  if (G.state.cashier) { const m = G.customers.person('#ff8c1a'); m.g.position.set(ct.x+.75,0,ct.z-.3); m.g.rotation.y = -Math.PI/2; scene.add(m.g); workers.push(m); }
  for (let i = 0; i < G.state.stocker; i++) { const m = G.customers.person('#138808'); m.g.position.set(-1+i,0,-2.8); scene.add(m.g); workers.push(m); }
}

function staff(dt){
  const S = G.state, front = G.customers.queue[0];
  if (S.cashier && front && front.spot===0 && !front.path.length && UI.billing !== front) {
    if ((cashT += dt) > (S.pos ? 2.5 : 5)) { cashT = 0; game.completeSale(front); }
  } else cashT = 0;
  if (!S.stocker || (workT += dt) < 6/S.stocker) return;
  workT = 0;
  if (S.cartons.length) { const c = S.cartons.shift(); toGodown(c.pid, c.n); G.city.cartons(); return; }
  const all = S.units.flatMap((un,u) => un.slots.map((s,k) => ({s,u,k,type:un.type})));
  let job = all.filter(a => a.s.pid && a.s.qty < G.CAP && S.godown[a.s.pid] > 0).sort((a,b) => a.s.qty-b.s.qty)[0];
  if (!job) {
    const pid = Object.keys(S.godown).find(id => S.godown[id] > 0 && !all.some(a => a.s.pid===id));
    const free = pid && all.find(a => !a.s.pid && (a.type==='fridge') === G.P[pid].cold);
    if (free) { free.s.pid = pid; job = free; }
  }
  if (!job) return;
  const n = Math.min(5, G.CAP-job.s.qty, S.godown[job.s.pid]);
  job.s.qty += n; S.godown[job.s.pid] -= n; G.world.refreshSlot(S,job.u,job.k);
  const w = workers[(S.cashier?1:0)], p = G.world.positions(S.level)[job.u];
  if (w) { w.g.position.set(p.x+Math.sin(p.r)*.6, 0, p.z+Math.cos(p.r)*.6); w.g.rotation.y = p.r+Math.PI; }
}

// ---------- day cycle ----------
game.endDay = () => {
  const S = G.state;
  G.customers.list.forEach(game.returnItems); G.customers.clear();
  if (UI.open) UI.close();
  S.cartons.push(...S.orders.splice(0)); G.city.reset(); G.city.truck.mesh.position.x = 40; G.city.cartons();
  const rent = G.LEVELS[S.level].rent, wages = (S.cashier?G.WAGE.cashier:0) + S.stocker*G.WAGE.stocker;
  const report = {day:S.day, income:S.income, spent:S.expense, rent, wages, served:S.todayServed, repaid:S.loan};
  S.money -= rent + wages + S.loan; S.loan = 0;
  S.day++; S.time = 9*60; S.income = 0; S.expense = 0; S.todayServed = 0;
  game.save(); UI.dayEnd(report);
};

// ---------- save ----------
game.save = () => {
  if (!game.running) return false;
  // goods in customers' baskets or in your hands are saved as godown stock
  const s = JSON.parse(JSON.stringify(G.state));
  const add = (pid,n) => s.godown[pid] = (s.godown[pid]||0)+n;
  G.customers.list.forEach(c => { if (c.state!=='paid' && c.state!=='leave') c.items.forEach(i => add(i.pid,i.qty)); });
  if (G.carry) add(G.carry.pid, G.carry.qty);
  return G.store.set(G.KEY, s);
};
const loadSave = () => {
  const s = G.store.get(G.KEY);
  if (!s || s.v !== 1 || !Array.isArray(s.units) || typeof s.money !== 'number' || !G.LEVELS[s.level]) return null;
  return Object.assign(G.fresh(), s);
};

// ---------- interaction ----------
game.prompt = t => {
  if (!t) return '';
  if (t.type==='computer') return 'E: computer se maal mangao';
  if (t.type==='carton') { const c = G.state.cartons[t.i]; return c ? `E: carton uthao · ${c.n} × ${G.P[c.pid].name}` : ''; }
  if (t.type==='godown' && G.carry) return `E: ${G.carry.qty} × ${G.P[G.carry.pid].name} godown mein rakho`;
  if (t.type==='godown') return G.carry ? 'E: godown mein rakho' : 'E: godown kholo';
  if (t.type==='counter') {
    const c = G.customers.queue[0];
    return c && c.spot===0 && !c.path.length ? `E: ${c.name} ka bill banao` : 'Billing counter: abhi koi grahak nahi';
  }
  const s = G.state.units[t.u].slots[t.s];
  const name = s.pid ? `${G.P[s.pid].name} · ${s.qty}/${G.CAP} · ${R(G.state.prices[s.pid])}` : 'Khali jagah';
  const act = G.carry ? `E: ${G.P[G.carry.pid].name} rakho` : s.pid ? 'E: godown se bharo' : 'E: maal chuno';
  return `${name}<br>${act}${s.pid ? ' · F: daam · Q: hatao' : ''}`;
};
game.interact = (t, key='e') => {
  if (key==='q' && G.carry && (!t || t.type!=='slot')) return putAway();
  if (!t) return;
  if (t.type==='godown') { if (key==='e') G.carry ? putAway() : UI.godown(); return; }
  if (t.type==='computer') { if (key==='e') UI.buy(); return; }
  if (t.type==='carton') { if (key==='e') game.lift(t.i); return; }
  if (t.type==='counter') {
    const c = G.customers.queue[0];
    if (key==='e' && c && c.spot===0 && !c.path.length) UI.startBill(c);
    return;
  }
  const s = G.state.units[t.u].slots[t.s];
  if (key==='f') { if (s.pid) UI.inventory(s.pid); return; }
  if (key==='q') return game.clearSlot(t.u, t.s);
  if (!G.carry) {
    if (s.pid && G.state.godown[s.pid] > 0) game.take(s.pid);
    else if (s.pid) UI.toast(`Godown mein ${G.P[s.pid].name} nahi hai. Computer se mangao.`, 'bad');
    else UI.godown();
    if (!G.carry) return;
  }
  game.place(t.u, t.s);
};

function findTarget(){
  camera.updateMatrixWorld(); G.world.group.updateMatrixWorld();
  ray.setFromCamera(center, camera);
  const hit = ray.intersectObjects(G.world.interact, false)[0];
  return hit && hit.distance < 3 ? hit.object.userData : null;
}

// ---------- screens ----------
game.setQuality = q => {
  G.settings.quality = q; G.store.set('apnaMartSettings', G.settings);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, {low:.75, medium:1.25, high:2}[q]));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.far = q==='low' ? 30 : 60; camera.updateProjectionMatrix();
  if (game.running) G.state.units.forEach((u,i) => u.slots.forEach((_,k) => G.world.refreshSlot(G.state,i,k)));
};
game.pause = p => {
  if (!game.running) return;
  game.paused = p; G.player.keys = {};
  $('pause').classList.toggle('hidden', !p);
  if (p) { game.save(); if (document.pointerLockElement) document.exitPointerLock(); }
};
game.start = state => {
  G.state = state; G.carry = null; showHeld(); G.customers.clear(); G.player.reset(); G.city.reset();
  game.running = true; game.paused = false; UI.close();
  ['menu','pause'].forEach(i => $(i).classList.add('hidden')); $('hud').classList.remove('hidden');
  rebuild(); game.save(); UI.hud();
  UI.toast('Namaste! Computer se maal mangao. Truck dukaan ke peeche utarega.');
};

game.tick = dt => {
  const S = G.state;
  if (UI.open !== 'dayend') {
    S.time += dt*2;                       // 9 AM to 9 PM takes 6 minutes
    G.customers.update(dt); staff(dt); G.city.delivery(dt);
    if (S.time >= 21*60) game.endDay();
  }
  if (!UI.open) G.player.update(dt, camera);
  if ((hudT += dt) > .15) {
    hudT = 0; UI.hud();
    target = UI.open ? null : findTarget();
    $('prompt').innerHTML = game.prompt(target);
  }
  if ((saveT += dt) > 15) { saveT = 0; game.save(); }
};

function frame(t){
  requestAnimationFrame(frame);
  const fov = innerWidth < innerHeight ? 86 : 70;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const dt = Math.min(.05, (t-last)/1000 || 0); last = t;
  if (game.running && !game.paused) game.tick(dt);
  else if (!game.running) { camera.position.set(Math.sin(t/6000)*3, 3.8, 11); camera.rotation.set(-.15, Math.sin(t/6000)*.25, 0); }
  if (!game.running || !game.paused) { G.city.update(dt); G.decor.update(dt); }
  renderer.render(scene, camera);
}

function init(){
  if (!window.THREE) throw new Error('Three.js load nahi hua. Internet check karke page reload karo.');
  Object.assign(G.settings, G.store.get('apnaMartSettings')||{});
  renderer = new THREE.WebGLRenderer({canvas:$('game'), antialias:true, powerPreference:'high-performance'});
  scene = G.scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd3f5); scene.fog = new THREE.Fog(0x9fd3f5, 22, 55);
  camera = G.camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .08, 60); scene.add(camera);
  ray = new THREE.Raycaster(); center = new THREE.Vector2(0,0);
  G.world.init(scene); G.state = G.fresh(); G.world.rebuild(G.state);
  game.setQuality(G.settings.quality);
  G.player.bind($('game'));
  $('quality').value = G.settings.quality; $('sound').checked = G.settings.sound;

  if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
  const saved = loadSave();
  if (saved) { $('btn-continue').classList.remove('hidden'); $('btn-continue').textContent = `Aage khelo (Din ${saved.day}, ${R(saved.money)})`; }
  $('btn-continue').onclick = () => game.start(loadSave() || G.fresh());
  let armed = false;
  $('btn-new').onclick = () => {
    if (loadSave() && !armed) { armed = true; $('btn-new').textContent = 'Save mitane ke liye dobara dabao'; return; }
    game.start(G.fresh());
  };
  let armReset = false;
  $('btn-reset').onclick = () => {
    if (!armReset) { armReset = true; $('btn-reset').textContent = 'Pakka? Dobara dabao'; return; }
    armReset = false; $('btn-reset').textContent = '₹1,000 se dobara shuru'; game.start(G.fresh());
  };
  $('btn-resume').onclick = () => game.pause(false);
  $('btn-pause').onclick = () => game.pause(true);
  $('btn-save').onclick = () => UI.toast(game.save() ? 'Game save ho gaya' : 'Browser ne save rok diya', 'good');
  $('quality').onchange = e => game.setQuality(e.target.value);
  $('sound').onchange = e => { G.settings.sound = e.target.checked; G.store.set('apnaMartSettings', G.settings); };
  $('close').onclick = UI.close;
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => UI[b.dataset.open]());
  ['e','f','q'].forEach(k => $('t-'+k).onclick = () => { if (!UI.open) game.interact(findTarget(), k); });

  addEventListener('keydown', e => {
    if (!game.running || e.target.tagName==='INPUT' && e.code!=='Escape') return;
    if (e.code==='Escape') { if (UI.open) UI.close(); else game.pause(!game.paused); return; }
    if (game.paused) return;
    const menu = {KeyB:'buy', KeyI:'inventory', KeyU:'upgrades'}[e.code];
    if (menu && !e.repeat && UI.open!=='dayend' && UI.open!=='bill') { if (UI.open===menu) UI.close(); else UI[menu](); return; }
    if (UI.open) return;
    if (e.code.startsWith('Arrow')) e.preventDefault();
    G.player.keys[e.code] = true;
    const act = {KeyE:'e', KeyF:'f', KeyQ:'q'}[e.code];
    if (act && !e.repeat) game.interact(findTarget(), act);
  });
  addEventListener('keyup', e => G.player.keys[e.code] = false);
  addEventListener('blur', () => G.player.keys = {});
  document.addEventListener('pointerlockchange', () => {
    // the browser uses Esc to release the mouse, so treat that as pause
    if (!document.pointerLockElement && game.running && !UI.open && !game.paused) game.pause(true);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.running) game.pause(true); });
  addEventListener('beforeunload', () => game.save());
  addEventListener('resize', () => { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });
  requestAnimationFrame(frame);
}

try { init(); }
catch (e) { console.error(e); $('menu').classList.add('hidden'); $('error').classList.remove('hidden'); $('error-text').textContent = e.message; }
})();

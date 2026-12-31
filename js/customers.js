'use strict';
(() => {
const NAMES = ['Sharma ji','Priya','Verma aunty','Rahul','Gupta uncle','Sunita','Imran bhai','Kavya','Harpreet','Mrs. Iyer','Chintu','Lakshmi','Joseph','Fatima'];
const SKIN = ['#c68642','#a1665e','#e0ac69','#8d5524'];
const SHIRT = ['#e91e63','#3f51b5','#009688','#ff7043','#fdd835','#7b1fa2','#ffffff','#2e7d32'];
const pick = a => a[Math.random()*a.length|0];
const C = G.customers = {list:[], queue:[], spawnT:2};

function person(forceShirt){
  const {box,cyl,sph,lam,mesh} = G.world, g = new THREE.Group();
  const kind = pick(['man','woman','uncle','kid','student']), skin = lam(pick(SKIN)), top = lam(forceShirt || pick(SHIRT));
  const limb = (x,y,len,w,m) => { const p = new THREE.Group(); p.position.set(x,y,0); mesh(p, box(w,len,w), m, 0,-len/2,0); g.add(p); return p; };
  const legs = [-.11,.11].map(x => limb(x,.75,.75,.14,lam(kind==='uncle'?'#eceff1':'#37474f')));
  mesh(g, box(.42,.58,.25), top, 0,1.04,0);
  if (kind==='woman') { mesh(g, cyl(.2,.3,.7,10), top, 0,.5,0); const d = mesh(g, box(.12,.7,.29), lam(pick(SHIRT)), 0,1.04,0); d.rotation.z = .6; }
  if (kind==='uncle') mesh(g, box(.44,.3,.27), top, 0,.68,0);
  const arms = [-.27,.27].map(x => limb(x,1.3,.55,.1,skin));
  mesh(g, sph(.17), skin, 0,1.52,0);
  mesh(g, sph(.175), lam(kind==='uncle'?'#9e9e9e':'#1b1b1b'), 0,1.57,-.035);
  [-.06,.06].forEach(x => mesh(g, sph(.022), lam('#111111'), x,1.54,.155));
  if (kind==='woman') { mesh(g, sph(.09), lam('#1b1b1b'), 0,1.5,-.19); mesh(g, sph(.018), lam('#d50000'), 0,1.6,.16); }
  if (kind==='uncle') mesh(g, box(.12,.03,.02), lam('#616161'), 0,1.47,.16);
  if (kind==='student') mesh(g, box(.3,.38,.14), lam('#1565c0'), 0,1.08,-.2);
  if (kind==='kid') g.scale.set(.72,.72,.72);
  return {g, legs, arms};
}
C.person = person;

// --- Grid A* path finding inside the shop ---
const CELL = .3;
let grid, cols, rows, x0, z0;
C.buildGrid = () => {
  const {w,d} = G.world.size; x0 = -w/2; z0 = -d;
  cols = Math.ceil(w/CELL); rows = Math.ceil(d/CELL); grid = new Uint8Array(cols*rows);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = x0+(i+.5)*CELL, z = z0+(j+.5)*CELL, m = .14;
    if (G.world.colliders.some(c => x > c.x1-m && x < c.x2+m && z > c.z1-m && z < c.z2+m)) grid[j*cols+i] = 1;
  }
};
const cellOf = p => [Math.max(0,Math.min(cols-1,Math.floor((p.x-x0)/CELL))), Math.max(0,Math.min(rows-1,Math.floor((p.z-z0)/CELL)))];
C.path = (from,to) => {
  const [si,sj] = cellOf(from), [ti,tj] = cellOf(to), start = sj*cols+si, goal = tj*cols+ti;
  const prev = new Int32Array(cols*rows).fill(-1); prev[start] = start;
  const q = [start]; let head = 0, best = start, bd = Infinity;
  while (head < q.length) {
    const n = q[head++], i = n%cols, j = n/cols|0, dist = (i-ti)**2+(j-tj)**2;
    if (dist < bd) { bd = dist; best = n; }
    if (n === goal) break;
    for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const x = i+a, y = j+b, m = y*cols+x;
      if (x<0||y<0||x>=cols||y>=rows||prev[m]>=0||grid[m]) continue;
      if (a&&b&&(grid[j*cols+x]||grid[y*cols+i])) continue;
      prev[m] = n; q.push(m);
    }
  }
  const out = [];
  for (let n = best; n !== start; n = prev[n]) out.push({x:x0+(n%cols+.5)*CELL, z:z0+((n/cols|0)+.5)*CELL});
  return out.reverse();
};

// Spoken lines are drawn on a sprite above the head
C.say = (c, text, secs=3) => {
  C.hush(c);
  const t = G.world.canvasTex(512,128, x => {
    x.fillStyle = '#fffdf5'; x.fillRect(0,14,512,100); x.fillStyle = '#14213d';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    let s = 36; do { x.font = `bold ${s}px sans-serif`; s -= 2; } while (x.measureText(text).width > 490 && s > 14);
    x.fillText(text,256,64);
  });
  c.bubble = new THREE.Sprite(new THREE.SpriteMaterial({map:t}));
  c.bubble.scale.set(1.8,.45,1); c.bubble.position.set(0,2.15,0); c.m.g.add(c.bubble); c.sayT = secs;
};
C.hush = c => {
  if (!c.bubble) return;
  c.m.g.remove(c.bubble); c.bubble.material.map.dispose(); c.bubble.material.dispose(); c.bubble = null;
};

C.spawn = () => {
  const S = G.state, m = person(), side = Math.random()<.5 ? -1 : 1;
  const start = {x:side*(G.world.size.w/2+4), z:1.3};
  m.g.position.set(start.x,0,start.z); G.scene.add(m.g);
  const stocked = [...new Set(S.units.flatMap(u => u.slots).filter(s => s.pid && s.qty).map(s => s.pid))];
  const allowed = G.PRODUCTS.filter(p => p.level <= S.level).map(p => p.id);
  const want = [], n = 1 + (Math.random()*(2+S.level*.7)|0);
  for (let i = 0; i < n; i++) {
    // mostly things on display, sometimes something the shop does not have
    const pid = stocked.length && Math.random() < .85 ? pick(stocked) : pick(allowed);
    if (!want.includes(pid)) want.push(pid);
  }
  const c = {m, name:pick(NAMES), want, items:[], state:'enter', path:[{x:0,z:1.2},{x:0,z:-.7}], wait:0, patience:55+Math.random()*25, anim:Math.random()*9, upi:Math.random()<(S.soundbox?.65:.5), sayT:0};
  C.list.push(c); return c;
};

function nextItem(c){
  const S = G.state;
  while (c.want.length) {
    const pid = c.want.shift(), p = G.P[pid];
    for (let u = 0; u < S.units.length; u++) {
      const k = S.units[u].slots.findIndex(s => s.pid===pid && s.qty>0);
      if (k < 0) continue;
      const pos = G.world.positions(S.level)[u];
      c.target = {u,k,pid}; c.state = 'walk';
      c.path = C.path(c.m.g.position, {x:pos.x+Math.sin(pos.r)*.75, z:pos.z+Math.cos(pos.r)*.75});
      c.face = pos.r + Math.PI; return;
    }
    C.say(c, `Bhaiya, ${p.name} hai kya?`);
    G.game.rep(-.4); G.ui.toast(`${c.name} ne ${p.name} maanga, shelf par nahi tha`, 'bad');
  }
  if (c.items.length) { c.state = 'queue'; C.queue.push(c); c.spot = -1; }
  else leave(c, 'Kuch nahi mila…');
}

function leave(c, text){
  if (text) C.say(c, text);
  C.queue = C.queue.filter(q => q !== c);
  c.state = 'leave';
  c.path = C.path(c.m.g.position, {x:0,z:-.6}).concat([{x:0,z:1.2},{x:(Math.random()<.5?-1:1)*(G.world.size.w/2+5),z:1.4}]);
}
C.leave = leave;

C.remove = c => {
  C.hush(c); G.scene.remove(c.m.g);
  C.list = C.list.filter(o => o !== c); C.queue = C.queue.filter(o => o !== c);
};
C.clear = () => { [...C.list].forEach(C.remove); C.queue = []; C.spawnT = 2; };

function walk(c, dt){
  const p = c.m.g.position, t = c.path[0];
  if (!t) return false;
  const dx = t.x-p.x, dz = t.z-p.z, d = Math.hypot(dx,dz), step = 1.7*dt;
  if (d <= step) { p.x = t.x; p.z = t.z; c.path.shift(); }
  else { p.x += dx/d*step; p.z += dz/d*step; c.m.g.rotation.y = Math.atan2(dx,dz); }
  return true;
}

C.update = dt => {
  const S = G.state, L = G.LEVELS[S.level];
  C.spawnT -= dt;
  const cap = G.settings.quality==='low' ? Math.min(6,L.crowd) : L.crowd;
  if (C.spawnT <= 0 && S.time < 20.5*60 && C.list.length < cap) {
    C.spawn();
    const rush = S.time > 17*60 ? .65 : 1;
    C.spawnT = (15 - S.rep*.09) * rush / (1+S.level*.8) * (.7+Math.random()*.6);
  }
  for (const c of [...C.list]) {
    if (c.sayT > 0 && (c.sayT -= dt) <= 0) C.hush(c);
    let moving = false;
    if (c.state === 'enter' || c.state === 'walk') {
      moving = walk(c, dt);
      if (!moving) {
        if (c.state === 'enter') nextItem(c);
        else { c.state = 'browse'; c.wait = 1.2+Math.random()*1.5; c.m.g.rotation.y = c.face; }
      }
    } else if (c.state === 'browse') {
      c.m.arms[1].rotation.x = -1.4;
      if ((c.wait -= dt) <= 0) {
        const {u,k,pid} = c.target, s = S.units[u] && S.units[u].slots[k], price = S.prices[pid], p = G.P[pid];
        if (s && s.pid === pid && s.qty > 0) {
          if (price > p.mrp*1.1 && Math.random() < (price/p.mrp-1.1)*4) { C.say(c, `${p.name} ₹${price}? Bahut mehenga!`); G.game.rep(-.3); }
          else {
            const qty = Math.min(s.qty, Math.random()<.25 ? 2 : 1);
            s.qty -= qty; c.items.push({pid, qty, price}); G.world.refreshSlot(S,u,k);
          }
        }
        c.m.arms[1].rotation.x = 0; nextItem(c);
      }
    } else if (c.state === 'queue') {
      const i = C.queue.indexOf(c), ct = G.world.counter;
      if (c.spot !== i) { c.spot = i; c.path = C.path(c.m.g.position, {x:ct.x-.8-(i>3?.7:0), z:ct.z+.5-(i%4)*.7}); }
      moving = walk(c, dt);
      if (!moving) {
        c.m.g.rotation.y = Math.PI/2;
        if (i === 0 && !c.asked) { c.asked = true; C.say(c, c.upi ? 'UPI se payment karunga' : 'Bill bana do, cash hai'); }
      }
      if (G.ui.billing !== c && (c.patience -= dt*(i===0?1:.5)) <= 0) {
        G.game.returnItems(c); G.game.rep(-2); leave(c, 'Bahut der ho gayi!');
        G.ui.toast(`${c.name} bina khareede chala gaya, line bahut dheemi thi`, 'bad');
      }
    } else if (c.state === 'leave') {
      moving = walk(c, dt);
      if (!moving) { C.remove(c); continue; }
    }
    c.anim += dt*8;
    const sw = moving ? Math.sin(c.anim)*.6 : 0;
    c.m.legs[0].rotation.x = sw; c.m.legs[1].rotation.x = -sw;
    c.m.arms[0].rotation.x = -sw*.7;
    if (c.state !== 'browse') c.m.arms[1].rotation.x = sw*.7;
  }
};
})();

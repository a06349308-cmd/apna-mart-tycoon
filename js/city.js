'use strict';
// Living street (neighbour shops, traffic, people) and the delivery yard behind the shop
(() => {
const City = G.city = {vehicles:[], peds:[], cartonMeshes:[], truck:{phase:'idle', t:0, x:40, drop:0}};

function wheels(g, W, xs, z, r){ xs.forEach(x => [-z,z].forEach(o => { const t = W.mesh(g, W.cyl(r,r,.14,12), W.lam('#111111'), x,r,o); t.rotation.x = Math.PI/2; })); }

function vehicle(kind, color){
  const W = G.world, {box,lam,mesh} = W, g = new THREE.Group(), glass = lam('#90caf9');
  if (kind==='car') {
    mesh(g, box(2.6,.55,1.35), lam(color), 0,.62,0);
    mesh(g, box(1.4,.5,1.25), lam(color), -.15,1.14,0);
    mesh(g, box(1.2,.34,1.28), glass, -.15,1.15,0);
    mesh(g, box(.06,.14,1), lam('#fff59d'), 1.31,.68,0);
    wheels(g,W,[-.85,.85],.68,.3);
  } else if (kind==='bus') {
    mesh(g, box(5.4,1.7,1.6), lam(color), 0,1.35,0);
    mesh(g, box(5,.55,1.63), glass, -.1,1.7,0);
    mesh(g, box(5.42,.18,1.62), lam('#ffffff'), 0,1.05,0);
    [-1,1].forEach(s => { const o = mesh(g, box(3,.4,.03), W.label(['शहर बस · CITY BUS'],'#ffeb3b','#111111',512,80), 0,.78,s*.81); if (s<0) o.rotation.y = Math.PI; });
    wheels(g,W,[-1.8,1.8],.78,.38);
  } else if (kind==='auto') {
    mesh(g, box(1.8,.6,1.1), lam('#2e7d32'), 0,.55,0);
    mesh(g, box(1.3,.75,1.05), lam('#263238'), -.15,1.2,0);
    mesh(g, box(1.6,.16,1.2), lam('#fdd835'), -.1,1.66,0);
    wheels(g,W,[-.65],.52,.26); wheels(g,W,[.75],0,.26);
  } else { // bike, scooter or cycle with a rider
    const cycle = kind==='cycle';
    wheels(g,W,[-.5,.5],0,.28);
    mesh(g, box(.85,cycle?.07:.28,cycle?.06:.24), lam(color), 0,.52,0);
    mesh(g, box(.06,.5,.06), lam('#424242'), .45,.65,0);
    const rider = G.customers.person();
    rider.g.position.set(-.1,.02,0); rider.g.rotation.y = Math.PI/2; rider.g.scale.set(.85,.85,.85);
    rider.legs.forEach(l => l.rotation.x = -1.1); rider.arms.forEach(a => a.rotation.x = -1);
    g.add(rider.g);
  }
  return g;
}

function neighbourShops(g, w){
  const W = G.world, {box,cyl,sph,lam,mesh,label} = W;
  const shops = [
    [-1, ['गुप्ता मिठाई','JALEBI · SAMOSA'], '#f8bbd0', '#ad1457', ['#ff8f00','#ffca28']],
    [ 1, ['शर्मा चाय टपरी','CHAI ₹10'], '#c5e1a5', '#33691e', ['#8d6e63','#d7ccc8']],
    [-2, ['कपड़ा बाज़ार','SAREE · SUIT'], '#b3e5fc', '#01579b', ['#e91e63','#7b1fa2']],
    [ 2, ['मोबाइल रिचार्ज','MOBILE REPAIR'], '#d1c4e9', '#311b92', ['#212121','#546e7a']]
  ];
  shops.forEach(([slot,name,wall,board,goods],i) => {
    const s = Math.sign(slot), x = s*(w/2+2.4+(Math.abs(slot)-1)*4.3), h = 3+(i%2)*.9;
    mesh(g, box(3.9,h,.2), lam(wall), x,h/2,-2.6);
    [-1.95,1.95].forEach(o => mesh(g, box(.15,h,2.6), lam(wall), x+o,h/2,-1.3));
    mesh(g, box(4.05,.18,2.8), lam(board), x,h,-1.3);
    mesh(g, box(3.6,.75,.05), label(name,board,'#ffffff',512,108), x,h-.5,.05);
    const awn = mesh(g, box(3.9,.05,.8), lam(i%2?'#ffb300':'#e53935'), x,h-1,.35); awn.rotation.x = .25;
    mesh(g, box(3,.85,.6), lam('#8d5524'), x,.43,-.55);
    for (let k = 0; k < 7; k++) { mesh(g, sph(.13), lam(goods[k%2]), x-1.2+k*.4,.98,-.45); mesh(g, box(.3,.35,.15), lam(goods[(k+1)%2]), x-1.2+k*.4,1.7,-2.4); }
    const keeper = G.customers.person(); keeper.g.position.set(x,0,-1.4); g.add(keeper.g);
    mesh(g, cyl(.28,.28,.9,10), lam('#263238'), x,h+.55,-1.7);   // rooftop water tank
    W.colliders.push({x1:x-1.95, x2:x+1.95, z1:-2.6, z2:-.2});
  });
}

function streetLife(g, w){
  const W = G.world, {box,cyl,sph,lam,mesh,label} = W;
  // bunting across the road, tricolour flags and overhead wires
  for (let i = 0, x = -15; x <= 15; x += .7, i++) {
    const f = mesh(g, box(.28,.3,.02), lam(['#ff9933','#ffffff','#138808','#e91e63','#2196f3'][i%5]), x,4.55-Math.abs(Math.sin(x*.4))*.25,4);
    f.rotation.z = .785;
  }
  [4.95,4.8,4.65].forEach(y => mesh(g, box(40,.015,.015), lam('#212121'), 0,y,4));
  [-w/2-.4, w/2+.4].forEach(x => {
    mesh(g, cyl(.025,.025,1.3,6), lam('#9e9e9e'), x,3.6,.15);
    ['#ff9933','#ffffff','#138808'].forEach((c,i) => mesh(g, box(.6,.14,.02), lam(c), x+.32,4.15-i*.14,.15));
  });
  // golgappa cart and vegetable thela
  [[-w/2-5.5,3,'पानी पूरी ₹20','#e53935'], [w/2+6,3,'ताज़ी सब्ज़ी','#2e7d32']].forEach(([x,z,t,c],i) => {
    mesh(g, box(1.5,.12,.8), lam('#8d6e63'), x,.75,z);
    [-.55,.55].forEach(o => { const wh = mesh(g, cyl(.3,.3,.08,12), lam('#3e2723'), x+o,.3,z+.42); wh.rotation.x = Math.PI/2; });
    for (let k = 0; k < 8; k++) mesh(g, sph(.11), lam(i ? ['#e53935','#43a047','#8d6e63','#fb8c00'][k%4] : '#d7a86e'), x-.55+(k%4)*.36,.9,z-.15+(k>3?.3:0));
    mesh(g, box(1.4,.35,.04), label([t],c,'#ffffff',384,96), x,.5,z+.5);
    const seller = G.customers.person(); seller.g.position.set(x,0,z-.7); g.add(seller.g);
  });
}

function yard(g, state, w, d){
  const W = G.world, {box,lam,mesh,label,cyl} = W;
  mesh(g, box(w,.1,6), lam('#a1998f'), 0,-.06,-d-3);
  mesh(g, box(60,.1,4), lam('#4a4a4f'), 0,-.1,-d-8);
  [-1,1].forEach(s => mesh(g, box(.2,1.8,6), lam('#b5836a'), s*(w/2+.1),.9,-d-3));
  for (let i = -4; i <= 4; i++) mesh(g, box(.3,.012,.1), lam(i%2?'#212121':'#fdd835'), i*.32,.004,-d-4.6);
  mesh(g, box(2.2,.45,.05), label(['माल उतारने की जगह','LOADING / UNLOADING'],'#fdd835','#111111',512,108), -w/2+.02+1.4,1.9,-d-.16).rotation.y = Math.PI;
  for (let i = 0; i < 3; i++) mesh(g, cyl(.28,.28,.75,10), lam(['#1565c0','#c62828','#2e7d32'][i]), -w/2+.5,.38,-d-4.2-i*.65);

  const t = City.truck.mesh = new THREE.Group(); g.add(t);
  mesh(t, box(1.1,1.15,1.5), lam('#f57c00'), -1.45,1,0);
  mesh(t, box(.5,.45,1.52), lam('#90caf9'), -1.6,1.3,0);
  mesh(t, box(2.6,.18,1.55), lam('#455a64'), .45,.65,0);
  [-.75,.75].forEach(z => mesh(t, box(2.6,.55,.08), lam('#1565c0'), .45,1,z));
  [-.75,.75].forEach(z => { const o = mesh(t, box(2.3,.4,.02), label(['थोक माल · HORN OK PLEASE'],'#fff176','#b71c1c',512,88), .45,1,z*1.07); if (z<0) o.rotation.y = Math.PI; });
  City.load = new THREE.Group(); t.add(City.load);
  [-.35,.3,.95,1.45].forEach((x,i) => mesh(City.load, box(.5,.5,.6), lam('#b98a52'), x,1.02,i%2?.3:-.3));
  wheels(t,W,[-1.4,1.2],.78,.34);
  t.position.set(City.truck.x, 0, -d-6.6);
}

City.cartons = () => {
  const W = G.world, S = G.state, g = W.group; if (!g) return;
  City.cartonMeshes.forEach(o => { g.remove(o); W.interact = W.interact.filter(h => h !== o.userData.hit); });
  City.cartonMeshes = [];
  const {w,d} = W.size;
  S.cartons.slice(0,12).forEach((c,i) => {
    const o = new THREE.Group(), p = G.P[c.pid];
    o.position.set(-1.2+(i%4)*.75, Math.floor(i/4)*.52, -d-2.6);
    W.mesh(o, W.box(.62,.5,.55), W.lam('#c29158'), 0,.25,0);
    const face = W.label([p.name, '× '+c.n], '#fff3e0', '#4e342e', 256, 160);
    [1,-1].forEach(s => { const f = W.mesh(o, W.box(.5,.3,.01), face, 0,.26,s*.281); if (s<0) f.rotation.y = Math.PI; });
    const hit = W.mesh(o, W.box(.68,.54,.62), W.hitMat, 0,.27,0); hit.userData = {type:'carton', i};
    o.userData.hit = hit; W.interact.push(hit); g.add(o); City.cartonMeshes.push(o);
  });
};

City.build = (g, state, w, d) => {
  const W = G.world;
  neighbourShops(g, w); streetLife(g, w); yard(g, state, w, d);
  const low = G.settings.quality === 'low';
  City.vehicles = [['bus','#d32f2f',-18,1],['car','#1e88e5',-4,1],['bike','#c62828',8,1],['auto','#2e7d32',17,1],
                   ['car','#eeeeee',14,-1],['cycle','#212121',3,-1],['bike','#1565c0',-7,-1],['car','#8e24aa',-20,-1]]
    .filter((_,i) => !low || i%2===0)
    .map(([kind,color,x,dir]) => {
      const m = vehicle(kind,color); g.add(m); m.rotation.y = dir>0 ? 0 : Math.PI;
      m.position.set(x,0,dir>0 ? 6.5 : 9.2);
      return {m, x, dir, speed:{bus:3.2, car:4.6, auto:3.6, bike:5.2, cycle:2}[kind]};
    });
  City.peds = Array.from({length:low?4:10}, (_,i) => {
    const m = G.customers.person(), dir = i%2 ? 1 : -1, z = [2.1,2.5,10.9,11.3][i%4];
    g.add(m.g); m.g.rotation.y = dir*Math.PI/2; m.g.position.set(-18+i*3.7,0,z);
    return {m, dir, speed:.8+(i%3)*.25, anim:i};
  });
};

City.update = dt => {
  City.vehicles.forEach(v => {
    // never drive through the vehicle ahead in the same lane
    const gap = Math.min(99, ...City.vehicles.filter(o => o!==v && o.dir===v.dir).map(o => ((o.x-v.x)*v.dir+60)%60));
    v.x += v.dir*v.speed*dt*(gap < 6 ? Math.max(0,(gap-4)/2) : 1);
    if (v.x > 30) v.x -= 60; if (v.x < -30) v.x += 60;
    v.m.position.x = v.x;
  });
  City.peds.forEach(p => {
    const g = p.m.g; g.position.x += p.dir*p.speed*dt;
    if (g.position.x > 20) g.position.x = -20; if (g.position.x < -20) g.position.x = 20;
    p.anim += dt*p.speed*5;
    const sw = Math.sin(p.anim)*.55;
    p.m.legs[0].rotation.x = sw; p.m.legs[1].rotation.x = -sw; p.m.arms[0].rotation.x = -sw; p.m.arms[1].rotation.x = sw;
  });
};

// Delivery truck: comes after an order, unloads one carton at a time, drives away
City.delivery = dt => {
  const S = G.state, T = City.truck;
  if (T.phase==='idle') {
    if (!S.orders.length) return;
    if ((T.t += dt) > 5) { T.phase = 'in'; T.x = 24; T.t = 0; City.load.visible = true; G.ui.toast('🚚 Delivery truck is coming to the back gate'); }
  } else if (T.phase==='in') {
    T.x = Math.max(0, T.x-7*dt);
    if (!T.x) { T.phase = 'unload'; T.drop = 0; G.ui.beep(300,.3); }
  } else if (T.phase==='unload') {
    if ((T.drop += dt) > .7) {
      T.drop = 0;
      if (S.orders.length) { S.cartons.push(S.orders.shift()); City.cartons(); G.ui.beep(420); }
      else { T.phase = 'out'; City.load.visible = false; G.ui.toast('📦 Unloading done. Cartons are behind the shop.', 'good'); G.game.save(); }
    }
  } else if ((T.x -= 7*dt) < -26) { T.phase = 'idle'; T.x = 40; T.t = 0; }
  T.mesh.position.x = T.x;
};
City.reset = () => Object.assign(City.truck, {phase:'idle', t:0, x:40, drop:0});
})();

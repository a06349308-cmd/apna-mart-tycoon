'use strict';
(() => {
const geo = {}, mat = {}, tex = {};
const box = (w,h,d) => geo[`b${w},${h},${d}`] || (geo[`b${w},${h},${d}`] = new THREE.BoxGeometry(w,h,d));
const cyl = (a,b,h,s=10) => geo[`c${a},${b},${h},${s}`] || (geo[`c${a},${b},${h},${s}`] = new THREE.CylinderGeometry(a,b,h,s));
const sph = r => geo['s'+r] || (geo['s'+r] = new THREE.SphereGeometry(r,10,8));
const lam = c => mat[c] || (mat[c] = new THREE.MeshLambertMaterial({color:c}));
let hitMat;

function canvasTex(w,h,draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}
// Cached text label, so rebuilding the shop never creates duplicate textures
function label(lines, bg, fg, w=256, h=128){
  const key = lines.join('|')+bg+fg+w+h;
  if (!tex[key]) tex[key] = new THREE.MeshBasicMaterial({map:canvasTex(w,h,(x)=>{
    x.fillStyle = bg; x.fillRect(0,0,w,h);
    x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(6,6,w-12,h-12);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((t,i) => {
      let s = Math.floor(h/(lines.length+1) * (i===0?1.15:0.9));
      do { x.font = `bold ${s}px sans-serif`; s -= 2; } while (x.measureText(t).width > w-24 && s > 10);
      x.fillText(t, w/2, h*(i+0.5)/lines.length);
    });
  })});
  return tex[key];
}
function mesh(parent, g, m, x=0, y=0, z=0){
  const o = new THREE.Mesh(g, m); o.position.set(x,y,z); parent.add(o); return o;
}
const sign = (parent, lines, bg, fg, w, h, x, y, z, ry=0) => {
  const o = mesh(parent, box(w,h,0.04), label(lines,bg,fg,512,Math.max(64,Math.round(512*h/w))), x,y,z);
  o.rotation.y = ry; return o;
};

// One product item (low-poly, shared geometry and material)
function productMesh(pid){
  const p = G.P[pid], g = new THREE.Group(), pack = label([p.name,p.hi], p.color, p.color==='#eee8d5'?'#333':'#fff');
  switch (p.shape) {
    case 'bottle':
      mesh(g, cyl(.065,.065,.24), lam(p.color), 0,.12,0);
      mesh(g, cyl(.025,.05,.07,8), lam(p.color), 0,.27,0);
      mesh(g, cyl(.028,.028,.025,8), lam('#ffffff'), 0,.315,0);
      mesh(g, box(.1,.09,.01), pack, 0,.12,.066); break;
    case 'fruit': {
      const cols = pid==='veg' ? ['#43a047','#e53935','#8d6e63'] : ['#ffb300','#e53935','#fdd835'];
      [[-.05,.055,0],[.055,.055,.01],[0,.13,0]].forEach((v,i) => mesh(g, sph(.058), lam(cols[i]), ...v));
      break; }
    case 'sack':
      mesh(g, cyl(.085,.1,.24,8), lam(p.color), 0,.12,0);
      mesh(g, box(.13,.11,.01), pack, 0,.12,.098); break;
    default: {
      const d = {packet:[.2,.14,.08], bag:[.18,.25,.08], bar:[.2,.09,.06], box:[.2,.17,.13], carton:[.13,.27,.11]}[p.shape];
      mesh(g, box(...d), lam(p.color), 0,d[1]/2,0);
      mesh(g, box(d[0]*.92,d[1]*.8,.008), pack, 0,d[1]/2,d[2]/2+.004);
    }
  }
  return g;
}

// Where shop unit number i stands. Back wall fills first, then side walls, then centre aisles.
function positions(level){
  const L = G.LEVELS[level], W = L.w, D = L.d, out = [];
  for (let x = -W/2+1.2; x <= W/2-2.35; x += 1.9) out.push({x, z:-D+.35, r:0});
  for (let z = -2.4; z >= -(D-1.9); z -= 1.9) out.push({x:-W/2+.35, z, r:Math.PI/2});
  for (let z = -4.6; z >= -(D-1.9); z -= 1.9) out.push({x:W/2-.35, z, r:-Math.PI/2});
  for (let x = -W/2+3.3, col = 0; x <= W/2-3.8; x += 2.3, col++)
    for (let z = -3.6; z >= -(D-2.9); z -= 1.9) out.push({x, z, r:col%2 ? -Math.PI/2 : Math.PI/2});
  return out;
}

const W = G.world = {interact:[], colliders:[], unitViews:[], group:null, positions, productMesh, box, cyl, sph, lam, mesh, label, canvasTex};

W.init = scene => {
  W.scene = scene;
  hitMat = W.hitMat = new THREE.MeshBasicMaterial({visible:false});
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x66554a, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 0.45); sun.position.set(4,10,6); scene.add(sun);
};

function hit(parent, w,h,d, x,y,z, data){
  const o = mesh(parent, box(w,h,d), hitMat, x,y,z); o.userData = data; W.interact.push(o); return o;
}
function collide(x,z,w,d){ W.colliders.push({x1:x-w/2, x2:x+w/2, z1:z-d/2, z2:z+d/2}); }

W.rebuild = state => {
  if (W.group) W.scene.remove(W.group);   // geometries/materials are cached and reused
  const g = W.group = new THREE.Group(); W.scene.add(g);
  W.interact = []; W.colliders = []; W.unitViews = [];
  const L = G.LEVELS[state.level], w = L.w, d = L.d;
  W.size = {w,d};

  // Zameen everywhere (below roads and buildings), then the tiled shop floor
  mesh(g, box(120,.1,80), lam('#8f7a5e'), 0,-.22,-10);
  mesh(g, box(w,.1,d), floorMat(w,d), 0,-.05,-d/2);
  mesh(g, box(1.3,.1,.3), lam('#8d4b32'), w/2-.75,-.049,-d-.07);   // back door step
  mesh(g, box(2.4,.1,.3), lam('#8d4b32'), 0,-.049,.02);            // front door step
  mesh(g, box(60,.1,4), lam('#9e948a'), 0,-.08,2);
  mesh(g, box(60,.1,7), lam('#4a4a4f'), 0,-.1,7.5);
  for (let x = -28; x < 30; x += 4) mesh(g, box(1.6,.02,.14), lam('#f5f0d0'), x,-.04,7.5);

  // Walls with a 2.4 m doorway
  const wall = lam('#f3d9a4'), trim = lam('#b5432c'), H = 3;
  // back wall with a door to the delivery yard
  const door = W.backDoor = w/2-.75;
  [[-w/2-.15, door-.65], [door+.65, w/2+.15]].forEach(([a,b]) => {
    mesh(g, box(b-a,H,.15), wall, (a+b)/2,H/2,-d-.07);
    collide((a+b)/2, -d-.07, b-a, .15);
  });
  mesh(g, box(1.3,.7,.15), wall, door,2.65,-d-.07);
  sign(g, ['पीछे · BACK','LOADING'], '#14213d','#ffffff', 1.2,.45, door,2.6,-d+.04);
  [-1,1].forEach(s => mesh(g, box(.15,H,d), wall, s*(w/2+.07),H/2,-d/2));
  const side = (w-2.4)/2;
  [-1,1].forEach(s => {
    mesh(g, box(side,H,.15), wall, s*(1.2+side/2),H/2,0);
    mesh(g, box(side,.6,.18), trim, s*(1.2+side/2),.3,0);
    collide(s*(1.2+side/2),0,side,.2);
  });
  mesh(g, box(2.4,.6,.15), wall, 0,2.7,0);

  // Shop signboard, awning, toran and interior banners
  sign(g, ['अपना मार्ट  APNA MART', L.name+' · किराना स्टोर'], '#c0392b', '#ffe9a8', Math.min(w,8), 1.1, 0,3.55,.1);
  for (let i = 0, x = -w/2+.25; x < w/2; x += .5, i++) {
    const a = mesh(g, box(.5,.05,.8), lam(i%2 ? '#ffffff' : '#ff8c1a'), x,2.88,.45); a.rotation.x = .25;
  }
  for (let i = 0; i <= 16; i++) {
    const x = -1.2+i*.15, y = 2.38 - Math.sin(i/16*Math.PI*4)**2*.1;
    mesh(g, sph(.05), lam(i%2 ? '#ffb300' : '#ff6f00'), x,y,.1);
    if (i%2) mesh(g, box(.07,.14,.02), lam('#2e7d32'), x,y-.11,.1);
  }
  sign(g, ['॥ शुभ लाभ ॥'], '#8b1e1e', '#ffd54f', 2.2,.5, 0,2.55,-d+.02);
  sign(g, ['ताज़ा सामान · सही दाम','FRESH GOODS · FAIR PRICE'], '#138808', '#ffffff', 2.4,.7, -w/2+.02,2.45,-d/2, Math.PI/2);
  sign(g, ['UPI यहाँ चलता है','CASH / UPI'], '#14213d', '#ffffff', 1.6,.6, w/2-.02,2.2,-2.2, -Math.PI/2);
  if (state.decor) {
    const rang = canvasTexOnce('rangoli', 256, x => {
      ['#e91e63','#ff9800','#ffeb3b','#4caf50','#2196f3'].forEach((c,i) => {
        const r = 120-i*22; x.fillStyle = c; x.beginPath();
        for (let k = 0; k < 8; k++) x.arc(128+Math.cos(k*Math.PI/4)*r*.55, 128+Math.sin(k*Math.PI/4)*r*.55, r*.42, 0, 7);
        x.fill();
      });
    });
    mesh(g, box(1.4,.006,1.4), rang, 0,.008,-1.4);
    [-1.5,1.5].forEach(x => { mesh(g, cyl(.14,.09,.1), lam('#a0522d'), x,.05,.4); mesh(g, sph(.05), lam('#ffca28'), x,.15,.4); });
    for (let x = -w/2+.5; x < w/2; x += .7) mesh(g, sph(.07), lam(['#e91e63','#ffeb3b','#4caf50','#2196f3'][Math.abs(Math.round(x*3))%4]), x,2.95,-d+.15);
  }

  buildStreet(g, w);
  buildCounter(g, state, w);
  buildComputer(g, w);
  G.city.build(g, state, w, d);
  G.decor.build(g, state, w, d);

  // Godown (storeroom stock) in the front-left corner
  const gx = -w/2+.6, gz = -.75;
  [[0,.25,0],[0,.75,0],[.55,.25,0]].forEach(v => {
    mesh(g, box(.52,.48,.6), lam('#b98a52'), gx+v[0],v[1],gz);
    mesh(g, box(.1,.485,.61), lam('#8d6437'), gx+v[0],v[1],gz);
  });
  sign(g, ['गोदाम','STOCK'], '#14213d','#ffffff', .8,.45, gx+.25,1.35,gz);
  hit(g, 1.2,1.1,.8, gx+.27,.55,gz, {type:'godown'});
  collide(gx+.27,gz,1.1,.65);

  const pos = positions(state.level);
  state.units.forEach((u,i) => {
    const p = pos[i], v = new THREE.Group();
    v.position.set(p.x,0,p.z); v.rotation.y = p.r; g.add(v);
    const cold = u.type === 'fridge', frame = lam(cold ? '#dfe9ee' : '#7a4a21');
    mesh(v, box(1.7,2,.06), lam(cold ? '#b7d4e2' : '#a06a35'), 0,1,-.24);
    [-.83,0,.83].forEach(x => mesh(v, box(.04,2,.48), frame, x,1,0));
    [.32,.87,1.42,1.98].forEach(y => mesh(v, box(1.7,.04,.48), frame, 0,y,0));
    if (cold) sign(v, ['COLD · ठंडा'], '#1565c0','#ffffff', 1.7,.22, 0,2.12,.22);
    const views = [];
    u.slots.forEach((s,k) => {
      const x = k%2 ? .42 : -.42, y = [1.44,.89,.34][Math.floor(k/2)];
      const items = new THREE.Group(); items.position.set(x,y,0); v.add(items);
      const tag = mesh(v, box(.55,.09,.01), hitMat, x,y-.06,.25);
      hit(v, .8,.5,.5, x,y+.23,.02, {type:'slot', u:i, s:k});
      views.push({items, tag});
    });
    W.unitViews.push(views);
    const side = Math.abs(Math.sin(p.r)) > .5;
    collide(p.x, p.z, side ? .5 : 1.72, side ? 1.72 : .5);
    u.slots.forEach((_,k) => W.refreshSlot(state,i,k));
  });
  G.city.cartons();
};

// Marble-style tiles with a red border, drawn once per shop size
function floorMat(w,d){
  const key = 'floor'+w+'x'+d, px = 64, t = 48;
  if (!tex[key]) tex[key] = new THREE.MeshLambertMaterial({map:canvasTex(w*px, d*px, (x,W,H) => {
    for (let i = 0; i*t < W; i++) for (let j = 0; j*t < H; j++) {
      x.fillStyle = (i+j)%2 ? '#e9dcc3' : '#cdb592'; x.fillRect(i*t,j*t,t,t);
      x.fillStyle = 'rgba(120,90,60,.12)';
      for (let k = 0; k < 5; k++) x.fillRect(i*t+(i*13+k*17)%(t-6), j*t+(j*11+k*23)%(t-6), 5, 2);
      x.strokeStyle = '#9c8362'; x.lineWidth = 2; x.strokeRect(i*t,j*t,t,t);
    }
    x.strokeStyle = '#9b3d28'; x.lineWidth = 14; x.strokeRect(16,16,W-32,H-32);
  })});
  return tex[key];
}

function canvasTexOnce(key,size,draw){
  return tex[key] || (tex[key] = new THREE.MeshBasicMaterial({map:canvasTex(size,size,draw), transparent:true}));
}

W.refreshSlot = (state,u,k) => {
  const view = W.unitViews[u] && W.unitViews[u][k]; if (!view) return;
  const s = state.units[u].slots[k];
  while (view.items.children.length) view.items.remove(view.items.children[0]);
  if (!s.pid) { view.tag.material = hitMat; return; }
  const max = G.settings.quality === 'low' ? 3 : 6;
  for (let i = 0; i < Math.min(max, s.qty); i++) {
    const m = productMesh(s.pid);
    m.position.set((i%3-1)*.24, 0, i<3 ? .1 : -.1);
    view.items.add(m);
  }
  const p = G.P[s.pid];
  view.tag.material = label([`${p.name}  ₹${state.prices[s.pid]}` + (s.qty ? '' : ' · खाली')], s.qty ? '#fff8e1' : '#ffcdd2', '#222', 384, 64);
};

function buildCounter(g, state, w){
  const x = w/2-1.55, z = -2.1;
  mesh(g, box(.7,.95,2), lam('#8b4a22'), x,.475,z);
  mesh(g, box(.8,.06,2.1), lam(state.pos ? '#cfd8dc' : '#d9a066'), x,.98,z);
  sign(g, ['बिलिंग काउंटर','BILLING'], '#ff8c1a','#ffffff', 1.4,.55, x-.36,.55,z, -Math.PI/2);
  mesh(g, box(.3,.14,.4), lam('#37474f'), x,1.08,z+.55);
  mesh(g, box(.04,.26,.36), lam('#101820'), x-.02,1.29,z+.55);
  mesh(g, box(.03,.26,.2), label(['UPI QR','(game)'],'#ffffff','#111',128,160), x-.2,1.14,z-.45);
  if (state.pos) { mesh(g, box(.18,.08,.3), lam('#111111'), x,1.05,z); mesh(g, box(.12,.02,.04), lam('#ff1744'), x,1.1,z); }
  if (state.soundbox) mesh(g, box(.16,.22,.16), lam('#5e35b1'), x,1.12,z-.8);
  hit(g, 1,1.6,2.2, x,.9,z, {type:'counter'});
  collide(x,z,.75,2.05);
  W.counter = {x, z};
}

function buildComputer(g, w){
  const x = w/2-.55, z = -.36;
  mesh(g, box(.85,.06,.45), lam('#6d4c41'), x,.8,z);
  [-.36,.36].forEach(o => mesh(g, box(.06,.8,.4), lam('#4e342e'), x+o,.4,z));
  mesh(g, box(.56,.36,.04), lam('#101820'), x,1.12,z+.12);
  mesh(g, box(.5,.3,.01), label(['💻 माल ऑर्डर','ORDER STOCK'],'#0d47a1','#ffffff',256,150), x,1.12,z+.09).rotation.y = Math.PI;
  mesh(g, box(.34,.02,.14), lam('#cfd8dc'), x,.845,z-.08);
  hit(g, .8,.6,.45, x,1.05,z, {type:'computer'});
  collide(x,z,.85,.45);
}

function buildStreet(g, w){
  const names = [['शर्मा स्वीट्स','SHARMA SWEETS'],['गुप्ता क्लॉथ हाउस','GUPTA CLOTH HOUSE'],['राजू चाय','RAJU TEA'],['मोबाइल रिपेयर','MOBILE REPAIR'],['वर्मा मेडिकल','VERMA MEDICAL']];
  const cols = ['#f48fb1','#80cbc4','#ffcc80','#b39ddb','#a5d6a7'];
  names.forEach((n,i) => {
    const x = (i-2)*6.2;
    mesh(g, box(5.6,4+(i%3),2), lam(cols[i]), x,(4+(i%3))/2,13);
    sign(g, n, ['#880e4f','#004d40','#bf360c','#311b92','#1b5e20'][i], '#ffffff', 4,1, x,2.6,11.95, Math.PI);
    mesh(g, box(1.6,2,.05), lam('#4e342e'), x,1,11.98);
    [-1.6,1.6].forEach(o => mesh(g, box(.8,.8,.05), lam('#81d4fa'), x+o,3.6+(i%3)*.3,11.98));
  });
  // trees and electric poles
  [-w/2-2.5, w/2+4.5].forEach(x => { mesh(g, cyl(.12,.18,1.8,8), lam('#6d4c41'), x,.9,3.3); mesh(g, sph(.9), lam('#388e3c'), x,2.3,3.3); });
  [-12,12].forEach(x => mesh(g, cyl(.07,.09,5,8), lam('#757575'), x,2.5,4));
  // a resting cow
  const c = new THREE.Group(); c.position.set(-w/2-1.2,0,4.8); g.add(c);
  mesh(c, box(1.1,.55,.55), lam('#efebe9'), 0,.35,0);
  mesh(c, box(.38,.38,.34), lam('#efebe9'), .65,.72,0);
  mesh(c, box(.3,.2,.56), lam('#8d6e63'), -.15,.53,0);
  [-.1,.1].forEach(z => mesh(c, cyl(.01,.04,.16,6), lam('#a1887f'), .65,.98,z));
}
})();

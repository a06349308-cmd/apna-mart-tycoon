'use strict';
// Roof, ceiling fans, kirana details, and the loading yard behind the shop
(() => {
const D = G.decor = {fans:[], porter:null, t:0};

D.build = (g, state, w, d) => {
  const W = G.world, {box,cyl,sph,lam,mesh,label} = W;
  const flat = (c,key) => label([' '], c, c, 8, 8);    // unlit colour, so ceilings stay bright

  // Chhat: ceiling inside, beams, terrace and parapet outside
  mesh(g, box(w+.3,.08,d+.2), flat('#f7ead0'), 0,3.04,-d/2);
  mesh(g, box(w+.3,.06,d+.2), lam('#b08968'), 0,3.12,-d/2);
  for (let z = -1.2; z > -d; z -= 2.4) mesh(g, box(w,.12,.18), lam('#8d5a34'), 0,2.95,z);
  [[0,0,w+.4,.15],[0,-d,w+.4,.15],[-w/2,-d/2,.15,d],[w/2,-d/2,.15,d]].forEach(([x,z,a,b]) => mesh(g, box(a,.45,b), lam('#b5432c'), x,3.37,z));
  mesh(g, cyl(.45,.45,.8,12), lam('#212121'), -w/2+1,3.55,-d+1);
  mesh(g, cyl(.02,.02,1,6), lam('#757575'), w/2-.8,3.65,-d+.8);
  mesh(g, box(.6,.04,.04), lam('#757575'), w/2-.8,4.1,-d+.8);

  // tube lights and ceiling fans
  D.fans = [];
  for (let x = -w/2+2; x <= w/2-1.9; x += 4) for (let z = -2.4; z > -d+1; z -= 3.6) {
    mesh(g, box(1.1,.05,.1), flat('#ffffff'), x,2.86,z+1.1);
    mesh(g, cyl(.015,.015,.3,6), lam('#eeeeee'), x,2.85,z);
    const f = new THREE.Group(); f.position.set(x,2.68,z); g.add(f);
    mesh(f, cyl(.11,.11,.08,10), lam('#6d4c41'), 0,0,0);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group(); arm.rotation.y = i*Math.PI*2/3; f.add(arm);
      mesh(arm, box(.62,.015,.14), lam('#8d6e63'), .4,0,0);
    }
    D.fans.push(f);
  }

  // pillars, dado band and hanging chips "ladi" at the door
  [[-w/2+.08,-.12],[w/2-.08,-.12],[-w/2+.08,-d+.08]].forEach(([x,z]) => mesh(g, box(.16,3,.16), lam('#b5432c'), x,1.5,z));
  [-1,1].forEach(s => {
    mesh(g, box(.02,.7,d), lam('#2e7d6b'), s*(w/2-.01),.35,-d/2);
    for (let k = 0; k < 2; k++) {
      const x = s*(1.45+k*.3);
      mesh(g, box(.015,1.2,.015), lam('#eeeeee'), x,1.9,.16);
      for (let i = 0; i < 5; i++) mesh(g, box(.2,.2,.05), lam(['#fbc02d','#e53935','#43a047','#1e88e5','#ef6c00'][(i+k)%5]), x,2.4-i*.23,.19);
    }
    // grain sacks and a potted plant outside
    const sx = s*2.6;
    mesh(g, cyl(.24,.28,.5,10), lam('#c8a165'), sx,.25,.45);
    mesh(g, cyl(.22,.22,.05,10), lam(s>0?'#e0932f':'#eee8d5'), sx,.52,.45);
    mesh(g, cyl(.16,.11,.28,8), lam('#a0522d'), s*1.35,.14,.35);
    mesh(g, sph(.22), lam('#2e7d32'), s*1.35,.45,.35);
  });
  // counter jars and calendar
  const cx = w/2-1.55;
  [-.05,.22].forEach((o,i) => {
    mesh(g, cyl(.11,.11,.24,10), lam(i?'#ffcc80':'#ef9a9a'), cx+.12,1.13,-2.1+o);
    mesh(g, cyl(.08,.08,.05,10), lam('#c62828'), cx+.12,1.27,-2.1+o);
  });
  mesh(g, box(.02,.6,.45), label(['कैलेंडर','2027'],'#ffffff','#b71c1c',192,256), w/2-.02,1.7,-3.4);

  yard(g, w, d);
};

function yard(g, w, d){
  const W = G.world, {box,cyl,sph,lam,mesh,label} = W, door = W.backDoor, end = -d-6;
  // paved floor
  for (let x = -w/2+.5; x < w/2; x += 1) for (let j = 0; j < 6; j++)
    mesh(g, box(.96,.02,.96), lam((Math.round(x+w)+j)%2 ? '#b7aea2' : '#a89f93'), x,.001,-d-.6-j);
  // back boundary wall with a wide open gate for the truck
  const side = (w-4.4)/2;
  [-1,1].forEach(s => {
    mesh(g, box(side,1.6,.2), lam('#c98f6b'), s*(2.2+side/2),.8,end);
    mesh(g, box(side,.1,.26), lam('#8d4b32'), s*(2.2+side/2),1.65,end);
    mesh(g, box(.3,2.3,.3), lam('#8d4b32'), s*2.2,1.15,end);
    mesh(g, sph(.16), lam('#ffca28'), s*2.2,2.45,end);
    // side compound walls
    mesh(g, box(.26,.1,6), lam('#8d4b32'), s*(w/2+.1),1.85,-d-3);
  });
  mesh(g, box(4.7,.4,.1), label(['माल गेट · GOODS GATE'],'#14213d','#ffd54f',768,72), 0,2.4,end);
  // unloading platform marking
  [[0,-d-1.9,3.4,.08],[0,-d-3.4,3.4,.08],[-1.7,-d-2.65,.08,1.5],[1.7,-d-2.65,.08,1.5]].forEach(([x,z,a,b]) => mesh(g, box(a,.012,b), lam('#fdd835'), x,.02,z));
  // tin shed on the left with stacked crates
  [[-w/2+.15,-d-.3],[-w/2+1.7,-d-.3],[-w/2+.15,-d-2.6],[-w/2+1.7,-d-2.6]].forEach(([x,z]) => mesh(g, box(.08,2.3,.08), lam('#546e7a'), x,1.15,z));
  mesh(g, box(1.9,.06,2.7), lam('#90a4ae'), -w/2+.93,2.33,-d-1.45);
  [[0,0,0],[.6,0,0],[.3,1,0]].forEach(([x,y]) => mesh(g, box(.55,.45,.55), lam('#a1783f'), -w/2+.6+x,.23+y*.46,-d-.75));
  // handcart and a lamp post
  mesh(g, box(1.1,.08,.6), lam('#6d4c41'), w/2-.9,.42,-d-4.6);
  [-.3,.3].forEach(o => { const wh = mesh(g, cyl(.28,.28,.07,12), lam('#212121'), w/2-.9,.28,-d-4.6+o*1.1); wh.rotation.x = Math.PI/2; });
  mesh(g, cyl(.05,.07,3,8), lam('#424242'), w/2-.3,1.5,end+.4);
  mesh(g, sph(.13), lam('#fff59d'), w/2-.3,3.05,end+.4);
  // houses behind the back lane, so the view is not empty
  for (let i = -3; i <= 3; i++) {
    const h = 2.6+((i+3)%3)*.8, x = i*5;
    mesh(g, box(4.6,h,2), lam(['#ffe0b2','#c8e6c9','#bbdefb','#f8bbd0'][(i+3)%4]), x,h/2,-d-11.5);
    mesh(g, box(4.8,.2,2.2), lam('#8d4b32'), x,h,-d-11.5);
    mesh(g, box(1,1.6,.06), lam('#5d4037'), x-1,.8,-d-10.47);
    mesh(g, box(1,.8,.06), lam('#81d4fa'), x+.9,1.5,-d-10.47);
  }
  W.colliders.push({x1:-w/2, x2:-w/2+1.5, z1:-d-1.05, z2:-d-.45});
  // palledar who works at the truck
  const p = D.porter = G.customers.person('#c62828'); g.add(p.g);
  p.g.position.set(2.3,0,-d-5.2);
  p.box = mesh(p.g, box(.45,.3,.35), lam('#c29158'), 0,1.85,0); p.box.visible = false;
}

D.update = dt => {
  D.t += dt;
  D.fans.forEach(f => f.rotation.y += dt*7);
  const p = D.porter; if (!p) return;
  const busy = G.city.truck.phase === 'unload', d = G.world.size.d;
  const k = busy ? (1-Math.cos(D.t*3.2))/2 : 0;
  p.g.position.set(busy ? .4 : 2.3, 0, -d-5.2 + k*2);
  p.g.rotation.y = busy && Math.sin(D.t*3.2) < 0 ? Math.PI : 0;
  p.box.visible = busy && Math.sin(D.t*3.2) > 0;
  const sw = busy ? Math.sin(D.t*9)*.5 : 0;
  p.legs[0].rotation.x = sw; p.legs[1].rotation.x = -sw;
  p.arms.forEach(a => a.rotation.x = p.box.visible ? -2.9 : 0);
};
})();

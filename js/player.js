'use strict';
(() => {
const P = G.player = {x:0, z:-2.5, yaw:0, pitch:-.12, keys:{}, joy:{x:0,y:0}, bob:0};

P.reset = () => { P.x = 0; P.z = -2.2; P.yaw = 0; P.pitch = -.12; P.keys = {}; };

function blocked(x,z){
  const {w,d} = G.world.size, r = .27;
  if (z > 4 || z < -d-6+r) return true;
  if (z < -d && Math.abs(x) > w/2-r) return true;
  if (z < .2 && Math.abs(x) > w/2-r) return true;
  if (Math.abs(x) > w/2+5) return true;
  return G.world.colliders.some(c => x > c.x1-r && x < c.x2+r && z > c.z1-r && z < c.z2+r);
}

P.update = (dt, cam) => {
  const k = P.keys;
  let f = (k.KeyW||k.ArrowUp?1:0) - (k.KeyS||k.ArrowDown?1:0) - P.joy.y;
  let s = (k.KeyD?1:0) - (k.KeyA?1:0) + P.joy.x;
  P.yaw += ((k.ArrowLeft?1:0) - (k.ArrowRight?1:0)) * dt * 2;
  const len = Math.hypot(f,s);
  if (len > .05) {
    if (len > 1) { f /= len; s /= len; }
    const sp = (k.ShiftLeft||k.ShiftRight ? 4.6 : 2.6) * dt;
    const dx = (-Math.sin(P.yaw)*f + Math.cos(P.yaw)*s)*sp, dz = (-Math.cos(P.yaw)*f - Math.sin(P.yaw)*s)*sp;
    if (!blocked(P.x+dx, P.z)) P.x += dx;
    if (!blocked(P.x, P.z+dz)) P.z += dz;
    P.bob += sp*4;
  }
  cam.position.set(P.x, 1.6+Math.sin(P.bob)*.025, P.z);
  cam.rotation.order = 'YXZ'; cam.rotation.y = P.yaw; cam.rotation.x = P.pitch;
};

P.look = (dx,dy) => { P.yaw -= dx*.0025; P.pitch = Math.max(-1.3, Math.min(1.3, P.pitch - dy*.0025)); };

P.bind = canvas => {
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(()=>{}); } catch(err) {}
      }
    }
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY};
  });
  addEventListener('pointerup', e => { if (drag && drag.id===e.pointerId) drag = null; });
  addEventListener('pointercancel', () => drag = null);
  addEventListener('pointermove', e => {
    if (document.pointerLockElement === canvas) return P.look(e.movementX, e.movementY);
    if (drag && drag.id===e.pointerId) { P.look((e.clientX-drag.x)*1.6, (e.clientY-drag.y)*1.6); drag.x = e.clientX; drag.y = e.clientY; }
  });

  // touch joystick
  const joy = G.ui.$('joy'), knob = G.ui.$('knob'); let jid = null;
  const move = e => {
    const r = joy.getBoundingClientRect();
    let x = (e.clientX-r.left-r.width/2)/45, y = (e.clientY-r.top-r.height/2)/45;
    const l = Math.hypot(x,y); if (l > 1) { x /= l; y /= l; }
    P.joy.x = x; P.joy.y = y; knob.style.transform = `translate(${x*34}px,${y*34}px)`;
  };
  const end = () => { jid = null; P.joy.x = P.joy.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); move(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId===jid) move(e); });
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
};
})();

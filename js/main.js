// SCENT / SIGNAL — The Breathing Pavilion (Scent Lab · utopian walkthrough).
// Place → plant → scent, built as a garden on the Datça peninsula. Scent is invisible, so here it is
// made visible (coloured plumes carried by the meltem wind) and audible (each plant has its own drone,
// mixed by what is around you: a "virtual nose"). Harvest drops from the beds into the Still, compose a
// two- or three-oil blend, read its sensory radar, diffuse it through the pavilion, export it as JSON.
import * as THREE from 'three';
import { createEngine, box, canvasTex, enterTarget, label3d, Panel, panelBG, rowButtons, COL, SANS, MONO, roundRect, clamp } from './core/engine.js?v=1';

const ACC = '#E0569B';
const E = createEngine({
  title: 'SCENT / SIGNAL', short: 'SCENT/SIGNAL', titleSize: 104, accent: ACC, site: { W: 100, D: 84 }, spawn: { x: 0, z: 26, yaw: 0 },
  kicker: 'EXPERIMENTAL WORKSHOP · SCENT EXPERIMENT LAB · DATÇA · UTOPIAN WALKTHROUGH',
  titleLines: ['the breathing pavilion — model 1:70', 'scent made visible: plumes ride the meltem from eight Datça plants', 'point at the garden and pinch (click) to step in at 1:1'],
  sky: ['#5E9AD6', '#F3E7D2', '#F4E3C6'], fog: ['#F1E6D3', 60, 260], hemi: ['#F4EEDF', '#B9A07A', 1.1], sunColor: '#FFE9C7', sunPos: [30, 55, -20],
  places: [{ label: 'The\nStill', name: 'The Still — compose a blend', x: 0, z: 9, yaw: 0 }, { label: 'Thyme\nterrace', name: 'Thyme terrace', x: 15, z: 14, yaw: .9 }, { label: 'Sea\nedge', name: 'Sea edge — where the meltem comes from', x: 0, z: -24, yaw: Math.PI }, { label: 'Garden\ngate', name: 'Garden gate', x: 0, z: 26, yaw: 0 }],
  welcome: 'Welcome to the breathing pavilion. Scent is made visible here: coloured plumes carried by the wind. Click the garden to step in, then harvest drops from the plants.',
  vrWelcome: 'Welcome to the breathing pavilion. Pinch a glowing sample above a plant to harvest a drop. Turn your left palm up for the menu.',
  wrist: [
    { label: () => 'Sun\n' + SUNS[ST.sun].name, click: () => setSun((ST.sun + 1) % SUNS.length) },
    { label: () => 'Wind\n' + WINDS[ST.wind].name, click: () => setWind((ST.wind + 1) % WINDS.length) },
    { label: () => ST.diffusing > 0 ? 'Diffusing…' : 'Diffuse\nblend', on: () => ST.diffusing > 0, click: () => diffuse() },
    { label: () => ST.map ? 'Scent map\nON' : 'Scent map\noff', on: () => ST.map, click: () => { ST.map = !ST.map; E.dirty(); } },
    { label: 'Reset\nblend', click: () => resetBlend() },
    { label: () => E.S.narration ? 'Guide\nvoice ON' : 'Guide\nvoice off', on: () => E.S.narration, click: () => E.actions.guide() }
  ]
});
const { THREE: T, world, sound } = E;

/* ================================================================ plants (illustrative sensory profiles, 0–5) */
const AXES = ['Intensity', 'Pleasantness', 'Familiarity', 'Freshness', 'Sharpness'];
const PLANTS = [
  { name: 'Thyme', latin: 'Thymbra / Thymus', col: '#C46FB0', p: [4, 3, 4, 3, 4], d: ['Herbal', 'Spicy', 'Earthy'], f: 196.0 },
  { name: 'Sage', latin: 'Salvia fruticosa', col: '#9DB29A', p: [3, 3, 3, 4, 3], d: ['Herbal', 'Minty', 'Earthy'], f: 220.0 },
  { name: 'Rosemary', latin: 'Salvia rosmarinus', col: '#4E8F8C', p: [4, 3, 4, 4, 4], d: ['Herbal', 'Woody', 'Resinous'], f: 246.9 },
  { name: 'Lavender', latin: 'Lavandula stoechas', col: '#8A73D6', p: [3, 5, 5, 3, 2], d: ['Floral', 'Herbal', 'Sweet'], f: 261.6 },
  { name: 'Oregano', latin: 'Origanum onites', col: '#7FA54E', p: [4, 3, 4, 2, 4], d: ['Spicy', 'Herbal', 'Earthy'], f: 293.7 },
  { name: 'Myrtle', latin: 'Myrtus communis', col: '#2F7A62', p: [3, 4, 2, 4, 3], d: ['Resinous', 'Citrus', 'Herbal'], f: 329.6 },
  { name: 'Laurel', latin: 'Laurus nobilis', col: '#6C9A3E', p: [3, 4, 3, 3, 3], d: ['Herbal', 'Spicy', 'Woody'], f: 349.2 },
  { name: 'Pine', latin: 'Pinus brutia', col: '#2C5B48', p: [4, 4, 4, 4, 3], d: ['Resinous', 'Woody', 'Smoky'], f: 392.0 }
];
PLANTS.forEach(p => p.c = new T.Color(p.col));
const SUNS = [{ name: 'morning', heat: .45, pos: [40, 22, 30], col: '#FFD8A8', text: 'Morning: dew and cool air, the volatiles stay low.' }, { name: 'noon', heat: 1, pos: [10, 70, -10], col: '#FFF4E0', text: 'Noon: heat and sun stress raise the volatiles — plumes rise and spread.' }, { name: 'evening', heat: .65, pos: [-45, 18, -15], col: '#FFB57A', text: 'Evening: the warm ground keeps releasing scent while the wind falls.' }];
const WINDS = [{ name: 'calm', v: .25 }, { name: 'meltem', v: 1.6 }, { name: 'strong', v: 3.2 }];
const ST = { sun: 1, wind: 1, map: false, blend: [], diffusing: 0, history: [], breath: 0 };

/* ================================================================ site: terraces, sea, olive trees */
const M = {
  stone: new T.MeshStandardMaterial({ color: '#EEE5D3', roughness: .95 }), wall: new T.MeshStandardMaterial({ color: '#CDBFA6', roughness: 1 }), soil: new T.MeshStandardMaterial({ color: '#A88A68', roughness: 1 }),
  sea: new T.MeshStandardMaterial({ color: '#2E6F8E', roughness: .25, metalness: .1 }), copper: new T.MeshStandardMaterial({ color: '#B87333', roughness: .3, metalness: .85 }),
  glass: new T.MeshStandardMaterial({ color: '#DDEFF2', roughness: .05, transparent: true, opacity: .28, depthWrite: false }), col: new T.MeshStandardMaterial({ color: '#F6F1E6', roughness: .7 }),
  fabric: new T.MeshStandardMaterial({ color: '#F7F0E4', roughness: .9, side: T.DoubleSide }), olive: new T.MeshStandardMaterial({ color: '#9AA88A', roughness: 1, flatShading: true }), trunk: new T.MeshStandardMaterial({ color: '#7D6A55', roughness: 1 })
};
{
  const g = box(E.cfg.site.W, .6, E.cfg.site.D, M.stone, 0, -.3, 0, world, false); g.userData.floor = true; E.floors.push(g);
  const sea = new T.Mesh(new T.PlaneGeometry(E.cfg.site.W, 16).rotateX(-Math.PI / 2), M.sea); sea.position.set(0, .03, -E.cfg.site.D / 2 + 8); world.add(sea);
  box(E.cfg.site.W, .5, .6, M.wall, 0, .25, -E.cfg.site.D / 2 + 16.3, world);
  // dry-stone terrace walls: arcs around the pavilion (elevation read as rings)
  for (const R of [13.5, 29.5]) for (let a = 0; a < 40; a++) { const t0 = a / 40 * Math.PI * 2; if (Math.abs(Math.sin(t0)) < .12 && Math.cos(t0) > 0 === false && R > 20) continue; if (Math.abs(t0 - Math.PI / 2) < .18) continue; const x = Math.cos(t0) * R, z = Math.sin(t0) * R * .9; if (z < -24) continue; const w = box(R * Math.PI * 2 / 40 - .1, .55, .5, M.wall, x, .27, z, world); w.rotation.y = -t0 - Math.PI / 2; }
  // olive trees
  const pts = []; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + .3, r = 34 + (i * 7 % 6); const x = Math.cos(a) * r * 1.25, z = Math.sin(a) * r * .95; if (z > -22 && Math.abs(x) < 48 && Math.abs(z) < 40) pts.push([x, z]); }
  const crowns = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), M.olive, pts.length), trunks = new T.InstancedMesh(new T.CylinderGeometry(.12, .2, 1, 6), M.trunk, pts.length), m4 = new T.Matrix4();
  pts.forEach(([x, z], i) => { m4.compose(new T.Vector3(x, 2.6, z), new T.Quaternion(), new T.Vector3(2.2, 1.4, 2.2)); crowns.setMatrixAt(i, m4); m4.compose(new T.Vector3(x, 1, z), new T.Quaternion(), new T.Vector3(1, 2, 1)); trunks.setMatrixAt(i, m4); });
  crowns.castShadow = true; world.add(crowns, trunks);
}

/* ================================================================ the eight beds */
const BED_R = 21;
const beds = PLANTS.map((pl, k) => {
  const a = -Math.PI / 2 + (k + .5) / PLANTS.length * Math.PI * 2 + Math.PI / PLANTS.length * 0, x = Math.cos(a) * BED_R, z = Math.sin(a) * BED_R * .9 + 2;
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = -a + Math.PI / 2; world.add(g);
  const soil = box(7.5, .35, 3.4, M.soil, 0, .17, 0, g, false); soil.userData.floor = true; E.floors.push(soil);
  const shrubM = new T.MeshStandardMaterial({ color: pl.col, roughness: 1, flatShading: true }), n = 26, im = new T.InstancedMesh(new T.IcosahedronGeometry(.45, 0), shrubM, n), m4 = new T.Matrix4();
  for (let i = 0; i < n; i++) { const sx = (i % 9) / 8 * 6.6 - 3.3 + (Math.random() - .5) * .3, sz = Math.floor(i / 9) - 1 + (Math.random() - .5) * .3, s = .7 + Math.random() * .5; m4.compose(new T.Vector3(sx, .55 + s * .2, sz * 1.0), new T.Quaternion().setFromEuler(new T.Euler(0, Math.random() * 6, 0)), new T.Vector3(s, s * 1.1, s)); im.setMatrixAt(i, m4); }
  im.castShadow = true; g.add(im);
  // sample orb: pinch / click to harvest a drop
  const post = box(.06, 1.25, .06, M.copper, 0, .62 + .35, 2.2, g);
  const orb = new T.Mesh(new T.SphereGeometry(.22, 20, 14), new T.MeshStandardMaterial({ color: pl.col, emissive: pl.col, emissiveIntensity: .6, roughness: .3 })); orb.position.set(0, 1.75, 2.2); g.add(orb);
  const label = label3d([pl.name.toUpperCase(), pl.latin], { accent: pl.col, w: 640, h: 160 }); label.scale.set(2.6, .65, 1); label.position.set(0, 2.55, 2.2); g.add(label);
  const bed = { k, pl, g, x, z, orb, hov: 0 };
  orb.userData.pick = { down: () => harvest(k), hover: on => { bed.hov = on ? 1 : 0; if (on) { ST.focus = k; E.dirty(); } } }; E.picks.push(orb, im);
  im.userData.pick = orb.userData.pick;
  orb.userData.touch = { enter: () => harvest(k) }; E.touchables.push(orb);
  return bed;
});

/* ================================================================ the Breathing Pavilion + the Still */
const PR = 9, ROOF_Y = 4.6, petals = [];
{
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const c = new T.Mesh(new T.CylinderGeometry(.12, .16, ROOF_Y, 10), M.col); c.position.set(Math.cos(a) * PR, ROOF_Y / 2, Math.sin(a) * PR); c.castShadow = true; world.add(c); E.segments.push([c.position.x - .2, c.position.z, c.position.x + .2, c.position.z]); }
  const ring = new T.Mesh(new T.TorusGeometry(PR, .18, 8, 64).rotateX(Math.PI / 2), M.col); ring.position.y = ROOF_Y; world.add(ring);
  const inner = new T.Mesh(new T.TorusGeometry(2.4, .14, 8, 40).rotateX(Math.PI / 2), M.copper); inner.position.y = ROOF_Y + .9; world.add(inner);
  // 24 breathing fabric petals: hinged on the outer ring, rising towards the oculus; they inhale and exhale
  const sh = new T.Shape(); sh.moveTo(-1.25, 0); sh.lineTo(1.25, 0); sh.lineTo(.36, 6.4); sh.lineTo(-.36, 6.4); sh.closePath();
  const pg = new T.ShapeGeometry(sh);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, piv = new T.Group(); piv.position.set(Math.cos(a) * PR, ROOF_Y, Math.sin(a) * PR); piv.rotation.y = -a - Math.PI / 2; world.add(piv);
    const m = new T.Mesh(pg, M.fabric); m.castShadow = true; piv.add(m); petals.push(piv); E.roofs.push(piv);
  }
  const floor = new T.Mesh(new T.CylinderGeometry(PR + .6, PR + .8, .18, 64), new T.MeshStandardMaterial({ color: '#E6D8BF', roughness: .8 })); floor.position.y = .09; world.add(floor); floor.userData.floor = true; E.floors.push(floor);
  // mosaic compass of the meltem on the floor
  const mos = new T.Mesh(new T.CircleGeometry(PR - .3, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .8, map: canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#E6D8BF'; c.fillRect(0, 0, w, h); c.translate(512, 512); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * Math.PI * 2 - Math.PI / 2 + Math.PI / 8); c.fillStyle = PLANTS[i].col; c.globalAlpha = .55; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 500, -Math.PI / 8, Math.PI / 8); c.closePath(); c.fill(); c.restore(); } c.globalAlpha = 1; c.fillStyle = '#E6D8BF'; c.beginPath(); c.arc(0, 0, 330, 0, 7); c.fill(); c.fillStyle = '#7A5A3A'; c.font = '700 64px Arial'; c.textAlign = 'center'; c.fillText('MELTEM ↓', 0, -380); }) }));
  mos.position.y = .19; world.add(mos);
}
// the Still: copper alembic + three glass vessels that fill with drops
const still = new T.Group(); world.add(still);
{
  const base = new T.Mesh(new T.CylinderGeometry(1.4, 1.6, .9, 32), M.copper); base.position.y = .45; still.add(base);
  const bulb = new T.Mesh(new T.SphereGeometry(1.25, 32, 20), M.copper); bulb.position.y = 1.7; still.add(bulb);
  const neck = new T.Mesh(new T.CylinderGeometry(.18, .5, 1.8, 20), M.copper); neck.position.y = 3.2; still.add(neck);
  const arm = new T.Mesh(new T.CylinderGeometry(.09, .12, 3.2, 12), M.copper); arm.position.set(1.4, 3.6, 0); arm.rotation.z = -1.15; still.add(arm);
  still.position.set(0, 0, 0); still.children.forEach(c => c.castShadow = true);
  E.segments.push([-1.6, -1.6, 1.6, 1.6], [-1.6, 1.6, 1.6, -1.6]);
}
const vessels = [0, 1, 2].map(k => {
  const a = Math.PI / 2 + (k - 1) * .7, x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4;
  const g = new T.Group(); g.position.set(x, 0, z); world.add(g);
  const ped = new T.Mesh(new T.CylinderGeometry(.35, .4, .95, 20), M.col); ped.position.y = .47; g.add(ped);
  const gl = new T.Mesh(new T.CylinderGeometry(.28, .28, .7, 24, 1, true), M.glass); gl.position.y = 1.32; g.add(gl);
  const liq = new T.Mesh(new T.CylinderGeometry(.25, .25, 1, 24), new T.MeshStandardMaterial({ color: '#fff', roughness: .2, transparent: true, opacity: .85 })); liq.position.y = .99; liq.scale.y = .001; g.add(liq);
  return { g, liq, x, z };
});
// the blend made visible: a five-axis radar sculpture floating in the oculus
const radarMat = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .35, roughness: .4, transparent: true, opacity: .92, side: T.DoubleSide });
let radar = new T.Mesh(new T.BufferGeometry(), radarMat); radar.position.set(0, 6.2, 0); world.add(radar);

/* ================================================================ particles: plumes, blend cloud */
const NP = 1500, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pAlpha = new Float32Array(NP), P = [];
for (let i = 0; i < NP; i++) P.push({ alive: false, k: -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, a: 1 });
const dot = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3).setUsage(T.DynamicDrawUsage)); pGeo.setAttribute('color', new T.BufferAttribute(pCol, 3).setUsage(T.DynamicDrawUsage)); pGeo.setAttribute('alpha', new T.BufferAttribute(pAlpha, 1).setUsage(T.DynamicDrawUsage));
// soft coloured puffs whose size follows the world scale (tiny on the 1:70 model) and that fade out, not to black
const plumeMat = new T.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { map: { value: dot }, size: { value: .7 }, scale: { value: 1 }, px: { value: 600 } },
  vertexShader: 'attribute float alpha; varying float vA; varying vec3 vC; uniform float size; uniform float scale; uniform float px; void main(){ vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale * px / max(.05, -mv.z); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA * .75); if (gl_FragColor.a < .01) discard;\n#include <colorspace_fragment>\n}',
  vertexColors: true
});
const plumes = new T.Points(pGeo, plumeMat);
plumes.frustumCulled = false; plumes.renderOrder = 5; world.add(plumes);
let pNext = 0;
function spawn(k, x, y, z, life) { for (let t = 0; t < NP; t++) { const i = (pNext + t) % NP; if (!P[i].alive) { pNext = i + 1; Object.assign(P[i], { alive: true, k, x, y, z, vx: 0, vy: 0, vz: 0, age: 0, life }); return P[i]; } } return null; }
// scent map: which scent dominates each patch of ground
const GW = 50, GD = 42, grid = new Float32Array(GW * GD * 9), mapData = new Uint8Array(GW * GD * 4), mapTex = new T.DataTexture(mapData, GW, GD); mapTex.magFilter = T.LinearFilter; mapTex.colorSpace = T.SRGBColorSpace;
const mapMesh = new T.Mesh(new T.PlaneGeometry(E.cfg.site.W, E.cfg.site.D).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: mapTex, transparent: true, depthWrite: false, toneMapped: false })); mapMesh.position.y = .25; mapMesh.visible = false; world.add(mapMesh);

/* ================================================================ composing: harvest, blend, diffuse, export */
const drops = []; // flying droplets
function harvest(k) {
  const b = beds[k]; sound.resume();
  const ex = ST.blend.find(x => x.k === k);
  if (!ex && ST.blend.length >= 3) { E.toast('A blend has at most three oils (the Scent Lab’s triple). Reset, or add more of the same three.'); sound.blip(.5); return; }
  if (ex) ex.n++; else ST.blend.push({ k, n: 1 });
  ST.history.push(k);
  const o = b.orb.getWorldPosition(new T.Vector3()); drops.push({ k, from: o, t: 0 });
  sound.strike(PLANTS[k].f * 2, { vel: .35, decay: 1.2, wet: .5 }); ST.focus = k;
  E.toast(`${PLANTS[k].name}: one drop → the Still · ${describe()}`); E.dirty(); rebuildRadar();
}
function undo() { const k = ST.history.pop(); if (k === undefined) return; const ex = ST.blend.find(x => x.k === k); if (ex) { ex.n--; if (ex.n <= 0) ST.blend.splice(ST.blend.indexOf(ex), 1); } E.dirty(); rebuildRadar(); }
function resetBlend() { ST.blend = []; ST.history = []; ST.diffusing = 0; E.toast('Blend reset. Harvest new drops from the beds.'); E.dirty(); rebuildRadar(); }
function totals() { const t = ST.blend.reduce((a, b) => a + b.n, 0); return t; }
function scores() { const t = totals(); if (!t) return [0, 0, 0, 0, 0]; return AXES.map((_, a) => ST.blend.reduce((s, b) => s + PLANTS[b.k].p[a] * b.n, 0) / t); }
function tags() { const m = {}; ST.blend.forEach(b => PLANTS[b.k].d.forEach((d, i) => m[d] = (m[d] || 0) + b.n * (3 - i))); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]); }
function blendColor() { const c = new T.Color(0, 0, 0), t = totals(); if (!t) return new T.Color('#ffffff'); ST.blend.forEach(b => c.add(PLANTS[b.k].c.clone().multiplyScalar(b.n / t))); return c; }
function describe() { const t = totals(); return t ? ST.blend.map(b => `${PLANTS[b.k].name} ${b.n} (${Math.round(b.n / t * 100)}%)`).join(' + ') : 'empty'; }
function rebuildRadar() {
  const sc = scores(), sh = new T.Shape(); sc.forEach((v, i) => { const a = -Math.PI / 2 + i / 5 * Math.PI * 2, r = .25 + v / 5 * 2.1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }); sh.closePath();
  radar.geometry.dispose(); radar.geometry = new T.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  const c = blendColor(); radarMat.color.copy(c); radarMat.emissive.copy(c); radar.visible = totals() > 0;
  ST.blend.forEach((b, i) => { vessels[i].liq.material.color.copy(PLANTS[b.k].c); });
}
function diffuse() {
  if (!totals()) { E.say('Harvest at least one drop first: point at a glowing sample above a plant.', false); return; }
  ST.diffusing = 22; E.say(`Diffusing ${describe()}. The pavilion breathes it out; the ${WINDS[ST.wind].name} carries it across the garden.`, true); E.dirty();
}
function recipe() {
  const t = totals(), sc = scores();
  return {
    title: 'SCENT / SIGNAL — The Breathing Pavilion (virtual blend)', exported: new Date().toISOString(), kind: ST.blend.length >= 3 ? 'three-oil' : ST.blend.length === 2 ? 'two-oil' : 'single',
    ingredients: ST.blend.map(b => ({ oil_name: PLANTS[b.k].name, latin: PLANTS[b.k].latin, recorded_drops: b.n })), total_recorded_drops: t,
    ratios_percent: ST.blend.map(b => Math.round(b.n / t * 1000) / 10), sensory_scores: Object.fromEntries(AXES.map((a, i) => [a.toLowerCase(), Math.round(sc[i] * 10) / 10])), descriptors: tags(),
    conditions: { sun: SUNS[ST.sun].name, wind: WINDS[ST.wind].name }, note: 'Virtual drops only. Profiles are illustrative; sensory ratings are personal perceptions, not measured effects.'
  };
}
function exportJSON() { const blob = new Blob([JSON.stringify(recipe(), null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'scent-signal-blend.json'; document.body.appendChild(a); a.click(); a.remove(); E.toast('Recipe exported as JSON (same fields as the Scent Lab archive).'); }
function setSun(i) { ST.sun = i; const s = SUNS[i]; E.cfg.sunPos = s.pos; E.sun.position.set(...s.pos); E.sun.color.set(s.col); E.say(s.text, false); E.dirty(); }
function setWind(i) { ST.wind = i; E.say(`Wind: ${WINDS[i].name}. ${i === 0 ? 'Scents stay close to their plants.' : i === 1 ? 'The northern meltem carries the plumes inland, across the pavilion.' : 'Scents are torn away fast and mixed.'}`, false); E.dirty(); }
E.actions.diffuse = diffuse; E.actions.reset = resetBlend; E.actions.export = exportJSON; E.actions.sun = () => setSun((ST.sun + 1) % 3); E.actions.wind = () => setWind((ST.wind + 1) % 3); E.actions.smap = () => { ST.map = !ST.map; E.dirty(); }; E.actions.undo = undo;
E.isOn.smap = () => ST.map; E.isOn.diffuse = () => ST.diffusing > 0;
E.keys.j = diffuse; E.keys.r = resetBlend; E.keys.u = undo; E.keys.k = E.actions.sun; E.keys.l = E.actions.wind; E.keys.p = E.actions.smap;
'12345678'.split('').forEach((c, k) => E.keys[c] = () => harvest(k));

/* ================================================================ panels: composer + place → plant → scent */
const cbtn = [
  { label: () => ST.diffusing > 0 ? 'Diffusing…' : 'Diffuse blend', on: () => ST.diffusing > 0, click: () => diffuse() },
  { label: 'Undo drop', click: () => undo() }, { label: 'Reset', click: () => resetBlend() }, { label: 'Export JSON', click: () => exportJSON() }
];
const composer = new Panel({
  w: 2.1, h: 2.1 * 760 / 1024, px: 1024, py: 760, name: 'composer', buttons: rowButtons(cbtn, 30, 666, 964, 70), draw: (c) => {
    panelBG(c, 1024, 760, 22, 'rgba(30,14,24,.92)');
    c.fillStyle = ACC; c.font = `700 22px ${MONO}`; c.fillText('THE STILL · COMPOSE A TWO- OR THREE-OIL BLEND', 30, 52);
    const t = totals(); c.fillStyle = '#F3EEE4'; c.font = `800 44px ${SANS}`; c.fillText(t ? (ST.blend.length >= 3 ? 'Three-oil blend' : ST.blend.length === 2 ? 'Two-oil blend' : 'Single oil') : 'Harvest a drop', 28, 104);
    c.font = `600 20px ${MONO}`; c.fillStyle = '#C8CFDB';
    [0, 1, 2].forEach(i => { const b = ST.blend[i], y = 150 + i * 46; c.fillStyle = '#8D97AA'; c.fillText(`OIL ${i + 1}`, 30, y); if (b) { c.fillStyle = PLANTS[b.k].col; c.fillRect(110, y - 18, 22, 22); c.fillStyle = '#F3EEE4'; c.font = `700 26px ${SANS}`; c.fillText(`${PLANTS[b.k].name}`, 144, y + 2); c.font = `600 22px ${MONO}`; c.fillText(`${b.n} drop${b.n > 1 ? 's' : ''} · ${Math.round(b.n / t * 100)}%`, 330, y); } else { c.fillStyle = '#5D6472'; c.fillText('— point at a plant sample', 144, y); } c.font = `600 20px ${MONO}`; });
    // ratio bar
    let x = 30; c.fillStyle = '#2A2030'; c.fillRect(30, 300, 520, 22); ST.blend.forEach(b => { const w = b.n / Math.max(1, t) * 520; c.fillStyle = PLANTS[b.k].col; c.fillRect(x, 300, w, 22); x += w; });
    c.fillStyle = '#C8CFDB'; c.font = `600 20px ${MONO}`; c.fillText(`TOTAL ${t} drops`, 30, 352);
    c.fillStyle = '#8D97AA'; c.fillText('CHARACTER', 30, 400); c.fillStyle = '#F3EEE4'; c.font = `700 26px ${SANS}`; c.fillText(tags().join(' · ') || '—', 30, 436);
    c.fillStyle = '#8D97AA'; c.font = `600 18px ${MONO}`; c.fillText(`CONDITIONS · sun ${SUNS[ST.sun].name} · wind ${WINDS[ST.wind].name}`, 30, 486);
    c.fillStyle = '#C8CFDB'; c.font = `400 19px ${SANS}`; ['Virtual drops only. In the real lab: instructor-approved,', 'diluted stocks; never apply undiluted oils to skin.'].forEach((l, i) => c.fillText(l, 30, 530 + i * 26));
    // radar
    const cx = 790, cy = 330, R = 170, sc = scores(), ang = i => -Math.PI / 2 + i / 5 * Math.PI * 2;
    for (let lv = 1; lv <= 5; lv++) { c.beginPath(); for (let i = 0; i < 5; i++) { const xx = cx + Math.cos(ang(i)) * R * lv / 5, yy = cy + Math.sin(ang(i)) * R * lv / 5; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.closePath(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.5; c.stroke(); }
    c.fillStyle = '#C8CFDB'; c.font = `600 16px ${MONO}`; AXES.forEach((a, i) => { c.textAlign = Math.cos(ang(i)) < -.3 ? 'right' : Math.cos(ang(i)) > .3 ? 'left' : 'center'; c.fillText(`${a} ${sc[i].toFixed(1)}`, cx + Math.cos(ang(i)) * (R + 16), cy + Math.sin(ang(i)) * (R + 22) + 5); }); c.textAlign = 'left';
    if (t) { c.beginPath(); sc.forEach((v, i) => { const xx = cx + Math.cos(ang(i)) * R * v / 5, yy = cy + Math.sin(ang(i)) * R * v / 5; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }); c.closePath(); const col = '#' + blendColor().getHexString(); c.fillStyle = col + '66'; c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); }
  }
});
composer.mesh.position.set(-4.6, 1.55, 5.6); composer.mesh.rotation.y = .62; E.addPanel(composer, world);
box(.08, .9, .08, M.copper, -4.6, .45, 5.6, world);
const cond = [
  ...SUNS.map((s, i) => ({ label: s.name, on: () => ST.sun === i, click: () => setSun(i) })),
  ...WINDS.map((w, i) => ({ label: w.name, on: () => ST.wind === i, click: () => setWind(i) })),
  { label: () => ST.map ? 'Scent map ON' : 'Scent map', on: () => ST.map, click: () => { ST.map = !ST.map; E.dirty(); } }
];
cond.slice(0, 3).forEach((b, k) => Object.assign(b, { x: 200 + k * 200, y: 120, w: 186, h: 60, fs: 24 }));
cond.slice(3, 6).forEach((b, k) => Object.assign(b, { x: 200 + k * 200, y: 200, w: 186, h: 60, fs: 24 }));
Object.assign(cond[6], { x: 200, y: 280, w: 586, h: 60, fs: 24 });
const factors = new Panel({
  w: 1.7, h: 1.7 * 620 / 1024, px: 1024, py: 620, name: 'factors', buttons: cond, draw: (c) => {
    panelBG(c, 1024, 620, 22, 'rgba(30,14,24,.92)');
    c.fillStyle = ACC; c.font = `700 22px ${MONO}`; c.fillText('00 · PLACE → PLANT → SCENT · DATÇA 36.74° N', 30, 52);
    c.fillStyle = '#8D97AA'; c.font = `700 20px ${MONO}`; c.fillText('SUN & HEAT', 30, 158); c.fillText('WIND', 30, 238); c.fillText('READ IT', 30, 318);
    const F = [['SUN & HEAT', 'stress and metabolism → plume height'], ['SOIL & WATER', 'nutrient and water access'], ['ELEVATION', 'terraces: climate and phenology'], ['HARVEST', 'season and plant part'], ['EXTRACTION', 'the Still: method, time, heat'], ['PERCEPTION', 'here: colour + sound, your “nose”']];
    F.forEach(([a, b], i) => { const x = 30 + (i % 2) * 490, y = 386 + Math.floor(i / 2) * 70; c.fillStyle = '#F3EEE4'; c.font = `800 22px ${SANS}`; c.fillText(`0${i + 1} / ${a}`, x, y); c.fillStyle = '#C8CFDB'; c.font = `400 19px ${SANS}`; c.fillText(b, x, y + 28); });
  }
});
factors.mesh.position.set(4.8, 1.55, 5.4); factors.mesh.rotation.y = -.62; E.addPanel(factors, world);
box(.08, .9, .08, M.copper, 4.8, .45, 5.4, world);

/* ================================================================ synesthetic sound: one drone per plant */
const drones = PLANTS.map(pl => {
  const c = sound.ctx, g = c.createGain(); g.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  [1, 1.5, 2.004].forEach((m, i) => { const o = c.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = pl.f * m * (1 + (Math.random() - .5) * .003); const og = c.createGain(); og.gain.value = [.5, .2, .12][i]; o.connect(og).connect(lp); o.start(); });
  lp.connect(g).connect(sound.master); return g;
});
const seaBed = sound.bed('brown', 'lowpass', 380, 0), windBed = sound.bed('pink', 'bandpass', 700, 0, .6);

/* ================================================================ per frame */
enterTarget(E, { name: 'THE BREATHING PAVILION', sub: 'eight Datça plants · one Still', x: 0, z: 2, w: 50, d: 44, h: 6, spawn: [0, 26], yaw: 0 });
const near = new Float32Array(PLANTS.length);
const _c = new T.Color();
let mapT = 0;
E.onUpdate((dt, time, sdt) => {
  const sun = SUNS[ST.sun], wind = WINDS[ST.wind], wx = Math.sin(time * .07) * .25 * wind.v, wz = wind.v; // meltem: from the sea (north, −z) inland (+z)
  // emission from beds (heat drives volatiles)
  for (const b of beds) {
    const rate = (6 + 18 * sun.heat) * (1 + b.hov), n = Math.floor(rate * sdt + Math.random());
    for (let i = 0; i < n; i++) spawn(b.k, b.x + (Math.random() - .5) * 6, .8 + Math.random() * .6, b.z + (Math.random() - .5) * 3, 5 + Math.random() * 6);
    b.orb.scale.setScalar(1 + .15 * Math.sin(time * 3 + b.k) + b.hov * .35);
  }
  // the blend breathes out of the pavilion
  ST.breath += sdt; const inhale = .5 + .5 * Math.sin(time * .5);
  if (ST.diffusing > 0) { ST.diffusing -= sdt; const n = Math.floor(40 * sdt + Math.random()); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 1.2; spawn(-1, Math.cos(a) * r, 4.2 + Math.random(), Math.sin(a) * r, 12 + Math.random() * 6); } if (ST.diffusing <= 0) E.dirty(); }
  petals.forEach((p, i) => { const open = ST.diffusing > 0 ? 1 : .25 + .35 * inhale; p.rotation.x = -(.55 + .5 * open + .05 * Math.sin(time * .8 + i)); });
  // particles: advected by wind, buoyed by heat, a little turbulence
  const bc = blendColor(); near.fill(0); let nearAll = 0;
  for (let i = 0; i < NP; i++) {
    const q = P[i], j = i * 3;
    if (q.alive) {
      q.age += sdt; const tt = q.age / q.life;
      const turb = Math.sin(q.x * .35 + time * .9 + i) * .45, turb2 = Math.cos(q.z * .31 + time * .7 + i * .3) * .45;
      q.x += (wx + turb) * sdt; q.z += (wz + turb2) * sdt; q.y += ((q.k < 0 ? .1 : .18) + sun.heat * .3) * sdt * (1 - tt * .8);
      if (tt >= 1 || Math.abs(q.x) > 50 || Math.abs(q.z) > 42) q.alive = false;
      const fade = Math.min(1, q.age * 2) * (1 - tt), col = q.k < 0 ? bc : PLANTS[q.k].c;
      pPos[j] = q.x; pPos[j + 1] = q.y; pPos[j + 2] = q.z; pCol[j] = col.r; pCol[j + 1] = col.g; pCol[j + 2] = col.b; pAlpha[i] = fade;
      if (q.k >= 0 && Math.hypot(q.x - E.headV.x, q.z - E.headV.z) < 5) { near[q.k]++; nearAll++; }
    } else { pPos[j + 1] = -60; pAlpha[i] = 0; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; pGeo.attributes.alpha.needsUpdate = true;
  plumeMat.uniforms.scale.value = E.world.scale.x; plumeMat.uniforms.px.value = E.renderer.xr.isPresenting ? 900 : innerHeight * .75;
  // droplets fly to the Still
  for (let k = drops.length - 1; k >= 0; k--) {
    const d = drops[k]; d.t += sdt / 1.1; if (!d.m) { d.m = new T.Mesh(new T.SphereGeometry(.12, 12, 8), new T.MeshBasicMaterial({ color: PLANTS[d.k].col, toneMapped: false })); world.add(d.m); }
    const tgt = new T.Vector3(0, 3.9, 0), u = Math.min(1, d.t); d.m.position.lerpVectors(d.from, tgt, u); d.m.position.y += Math.sin(u * Math.PI) * 4;
    if (u >= 1) { world.remove(d.m); d.m.geometry.dispose(); drops.splice(k, 1); }
  }
  // vessels fill, radar sculpture spins
  const t = totals(); vessels.forEach((v, i) => { const b = ST.blend[i], h = b ? Math.min(.66, b.n * .07) : .001; v.liq.scale.y += (h - v.liq.scale.y) * Math.min(1, dt * 4); v.liq.position.y = .99 + v.liq.scale.y / 2; });
  radar.rotation.y += dt * .3; radar.position.y = 6.2 + .15 * Math.sin(time) + (ST.diffusing > 0 ? 1 : 0);
  // the virtual nose: drones follow what is around you
  if (sound.ctx.state === 'running') {
    const now = sound.t, inWalk = E.S.mode === 'walk';
    drones.forEach((g, k) => g.gain.setTargetAtTime(inWalk ? Math.min(.07, near[k] / 90 * .07) : 0, now, .4));
    seaBed.gain.setTargetAtTime(inWalk ? clamp(.09 - (E.headV.z + 30) * .002, .01, .09) : 0, now, .8);
    windBed.gain.setTargetAtTime(inWalk ? .008 + wind.v * .012 : 0, now, .6);
  }
  ST.near = near; ST.nearAll = nearAll;
  // scent map
  mapMesh.visible = ST.map && E.S.mode === 'walk' || ST.map && E.S.mode === 'model';
  mapT -= sdt; if (ST.map && mapT <= 0) {
    mapT = .3; grid.fill(0);
    for (const q of P) if (q.alive) { const gx = Math.floor((q.x / E.cfg.site.W + .5) * GW), gz = Math.floor((q.z / E.cfg.site.D + .5) * GD); if (gx >= 0 && gz >= 0 && gx < GW && gz < GD) grid[(gz * GW + gx) * 9 + (q.k < 0 ? 8 : q.k)] += 1; }
    for (let z = 0; z < GD; z++) for (let x = 0; x < GW; x++) { const o = (z * GW + x) * 9; let best = -1, bv = 0, sum = 0; for (let k = 0; k < 9; k++) { sum += grid[o + k]; if (grid[o + k] > bv) { bv = grid[o + k]; best = k; } } const r = ((GD - 1 - z) * GW + x) * 4; const col = best < 0 ? null : best === 8 ? bc : PLANTS[best].c; if (col) { _c.copy(col); mapData[r] = _c.r * 255; mapData[r + 1] = _c.g * 255; mapData[r + 2] = _c.b * 255; mapData[r + 3] = Math.min(200, sum * 22); } else mapData[r + 3] = 0; }
    mapTex.needsUpdate = true;
  }
});
E.whereText = () => { const d = Math.hypot(E.headV.x, E.headV.z - 0); if (d < PR) return 'Inside the breathing pavilion — the Still'; let b = null, bd = 6; beds.forEach(x => { const dd = Math.hypot(E.headV.x - x.x, E.headV.z - x.z); if (dd < bd) { bd = dd; b = x; } }); return b ? `${b.pl.name} bed — pinch the glowing sample to harvest` : E.headV.z < -20 ? 'Sea edge — the meltem comes from here' : 'Datça garden terraces'; };
E.liveUpdate = () => {
  const near = ST.near || [], tot = ST.nearAll || 0, top = PLANTS.map((p, k) => [p, near[k] || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  E.setLive(`<div class="lh"><b>${totals() ? describe() : 'No blend yet'}</b><i>live</i></div>
  <div class="lg"><div>Sun<b>${SUNS[ST.sun].name}</b></div><div>Wind<b>${WINDS[ST.wind].name}</b></div><div>Drops<b>${totals()}</b></div></div>
  <p><b>Your “nose”:</b> ${E.S.mode === 'walk' && tot ? top.map(([p, n]) => `${p.name} ${Math.round(n / tot * 100)}%`).join(' · ') : '—'}${ST.diffusing > 0 ? ' · <em>diffusing the blend…</em>' : ''}</p>`);
};
rebuildRadar(); setSun(1);
E.boot();

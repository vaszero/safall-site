// 시니어안심연구소 — 3D 집 모형 (Three.js r160)
// createHouse(canvas, { dark, state }) → { setState(name) }
import * as THREE from './three.module.min.js';

const C = {
  white: 0xf7f9fa, wall: 0xf2f4f3, wood: 0xe3cdb2, woodDark: 0xc9a27a, tile: 0xe4eff2,
  teal: 0x2b8197, tealSoft: 0x9fd3df, sand: 0xd8c6ae, gold: 0xd6b27a, skin: 0xf0d3c0,
  hair: 0xe9e9ee, staff: 0x167a8f, red: 0xff5b4f, green: 0x35d48a, accent: 0x5fd6f2, ink: 0x1d2b33,
};

const STATES = {
  hero:    { fix: 1, haz: 1, walk: 1, scan: 0, staff: 0, crowd: 0, path: 1, cam: [0.62, 0.6, 27], tgt: [0, 0.6, 0.2], shift: 4.2 },
  measure: { fix: 0.4, haz: 0, walk: 0, scan: 1, staff: 0, crowd: 0, path: 0, cam: [0.62, 0.22, 7.5], tgt: [-1.6, 0.95, 1.2] },
  teach:   { fix: 0.6, haz: 0, walk: 1, scan: 0, staff: 1, crowd: 0, path: 1, cam: [0.9, 0.42, 11], tgt: [0.6, 0.9, 0.4], follow: 1 },
  inspect: { fix: -1, haz: 1, walk: 0, scan: 0, staff: 0, crowd: 0, path: 0, cam: [0.78, 0.8, 25], tgt: [0.4, 0.4, 0.2] },
  course:  { fix: 1, haz: 0, walk: 0, scan: 0, staff: 1, crowd: 1, path: 0, cam: [0.55, 0.52, 30], tgt: [0, 2.4, 0.4] },
};

function rbox(w, h, d, r, mat) {
  r = Math.min(r, w / 2 - 0.01, d / 2 - 0.01);
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const bv = Math.min(r * 0.6, h * 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(h - 2 * bv, 0.001), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, bv, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function box(w, h, d, mat) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createHouse(canvas, opt = {}) {
  const dark = !!opt.dark;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.08 : 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 300);

  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x1b4456 : 0xd5e6ec, dark ? 1.0 : 1.25));
  const sun = new THREE.DirectionalLight(0xfff1df, dark ? 2.4 : 2.1);
  sun.position.set(9, 16, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0004; scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8fdcff, dark ? 1.6 : 0.6); rim.position.set(-10, 7, -9); scene.add(rim);

  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, ...o });
  const mat = {
    white: M(C.white), wall: M(C.wall, { roughness: 0.7, clearcoat: 0.1 }), wood: M(C.wood, { roughness: 0.6 }),
    woodDark: M(C.woodDark), tile: M(C.tile, { roughness: 0.3, clearcoat: 0.6 }), teal: M(C.teal, { roughness: 0.75, clearcoat: 0 }),
    tealSoft: M(C.tealSoft, { roughness: 0.8, clearcoat: 0 }), sand: M(C.sand, { roughness: 0.9, clearcoat: 0 }),
    gold: new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.85, roughness: 0.28 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xcfeef7, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, depthWrite: false }),
    skin: M(C.skin, { roughness: 0.7, clearcoat: 0 }), hair: M(C.hair, { roughness: 0.8, clearcoat: 0 }),
    staff: M(C.staff, { roughness: 0.6 }), ink: M(C.ink, { roughness: 0.4 }),
  };

  const root = new THREE.Group(); scene.add(root);

  // 바닥 그림자
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: dark ? 0.35 : 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.62; ground.receiveShadow = true; root.add(ground);

  // 받침대
  root.add(at(rbox(13.4, 0.6, 9.8, 0.7, mat.white), 0, -0.6, 0));
  const edge = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.04, 9.6), new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.8, roughness: 0.3 }));
  edge.position.set(0, -0.06, 0); root.add(edge);

  // 바닥
  root.add(at(box(6.6, 0.06, 8.8, mat.wood), -2.9, 0, 0));          // 거실
  root.add(at(box(5.8, 0.06, 4.6, mat.wood), 3.3, 0, -2.1));        // 침실
  root.add(at(box(5.8, 0.06, 4.2, mat.tile), 3.3, 0, 2.3));         // 욕실
  // 줄눈
  for (let i = 0; i < 7; i++) root.add(at(box(0.015, 0.065, 4.2, new THREE.MeshBasicMaterial({ color: 0xc8dde3 })), 0.9 + i * 0.8, 0, 2.3));

  // 벽
  const H = 3.1;
  root.add(at(box(12.4, H, 0.22, mat.wall), 0, 0, -4.4));           // 뒷벽
  root.add(at(box(0.22, H, 8.8, mat.wall), -6.2, 0, 0));            // 왼벽
  root.add(at(box(0.18, H, 3.4, mat.wall), 0.4, 0, -2.75));         // 거실|침실 (문 자리 남김)
  root.add(at(box(4.2, 1.15, 0.16, mat.wall), 4.1, 0, 0.2));        // 침실|욕실 낮은 벽
  root.add(at(box(0.16, 1.15, 2.2, mat.wall), 0.4, 0, 3.3));        // 거실|욕실 낮은 벽
  // 창
  [[-3.6, -4.28], [3.2, -4.28]].forEach(([x, z]) => {
    root.add(at(box(2.2, 1.5, 0.05, mat.glass), x, 1.1, z));
    const fr = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.8, roughness: 0.3 });
    root.add(at(box(2.3, 0.06, 0.08, fr), x, 1.05, z)); root.add(at(box(2.3, 0.06, 0.08, fr), x, 2.6, z));
    root.add(at(box(0.06, 1.55, 0.08, fr), x - 1.13, 1.05, z)); root.add(at(box(0.06, 1.55, 0.08, fr), x + 1.13, 1.05, z));
  });
  root.add(at(box(0.05, 1.5, 2.4, mat.glass), -6.08, 1.1, 1.2));

  // 계단 (뒷벽 왼쪽)
  for (let i = 0; i < 6; i++) root.add(at(box(0.62, 0.36 * (i + 1), 1.1, mat.woodDark), -5.6 + i * 0.62, 0, -3.7));
  // 거실 가구
  const sofa = new THREE.Group();
  sofa.add(at(rbox(2.8, 0.55, 1.05, 0.22, mat.teal), 0, 0.04, 0));
  sofa.add(at(rbox(2.8, 0.75, 0.3, 0.14, mat.teal), 0, 0.5, -0.4));
  sofa.add(at(rbox(0.3, 0.75, 1.05, 0.12, mat.teal), -1.3, 0.3, 0)); sofa.add(at(rbox(0.3, 0.75, 1.05, 0.12, mat.teal), 1.3, 0.3, 0));
  root.add(at(sofa, -3.2, 0, 2.9, Math.PI));
  root.add(at(rbox(1.5, 0.08, 0.8, 0.2, mat.wood), -3.2, 0.42, 1.2));
  [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([x, z]) => root.add(at(box(0.06, 0.42, 0.06, mat.gold), -3.2 + x, 0.03, 1.2 + z)));
  const rug = rbox(3.2, 0.04, 2.2, 0.3, mat.sand); root.add(at(rug, -3.2, 0.06, 1.3));
  // 식물
  root.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 24), mat.white), -5.5, 0.3, 3.7));
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), M(0x5c9b7a, { roughness: 0.9, clearcoat: 0, flatShading: true }));
  leaf.castShadow = true; leaf.scale.set(1, 1.3, 1); root.add(at(leaf, -5.5, 1.15, 3.7));

  // 침실
  root.add(at(rbox(2.3, 0.55, 3.0, 0.2, mat.white), 4.4, 0.04, -2.7));
  root.add(at(rbox(2.25, 0.16, 1.9, 0.18, mat.tealSoft), 4.4, 0.58, -2.2));
  root.add(at(rbox(0.8, 0.16, 0.45, 0.14, mat.white), 3.95, 0.6, -3.75)); root.add(at(rbox(0.8, 0.16, 0.45, 0.14, mat.white), 4.85, 0.6, -3.75));
  root.add(at(rbox(2.3, 1.1, 0.16, 0.06, mat.woodDark), 4.4, 0.04, -4.22));
  root.add(at(rbox(0.6, 0.55, 0.5, 0.08, mat.wood), 2.75, 0.04, -3.85));
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffc982, emissiveIntensity: 0 });
  root.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), mat.gold), 2.75, 0.8, -3.85));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 24, 1, true), shadeMat); shade.position.set(2.75, 1.15, -3.85); root.add(shade);
  const lamp = new THREE.PointLight(0xffc982, 0, 7, 1.6); lamp.position.set(2.75, 1.2, -3.6); root.add(lamp);
  // 바닥 발밑등 (밤길)
  const footLights = [];
  [[1.6, -0.6], [2.4, 0.0], [1.0, 0.9]].forEach(([x, z]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0 }));
    m.position.set(x, 0.08, z); root.add(m); footLights.push(m);
  });

  // 욕실
  root.add(at(rbox(2.7, 0.75, 1.35, 0.35, mat.white), 4.6, 0.04, 3.6));
  root.add(at(rbox(2.3, 0.08, 0.95, 0.3, new THREE.MeshPhysicalMaterial({ color: 0x9fdcec, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8 })), 4.6, 0.72, 3.6));
  const toilet = new THREE.Group();
  toilet.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 28), mat.white), 0, 0.25, 0));
  toilet.add(at(rbox(0.66, 0.6, 0.24, 0.08, mat.white), 0, 0.3, -0.34));
  toilet.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  root.add(at(toilet, 1.5, 0.04, 3.7));
  root.add(at(rbox(0.9, 0.85, 0.5, 0.1, mat.white), 2.7, 0.04, 3.95));

  // 고칠 것 (fix)
  const fixes = new THREE.Group(); root.add(fixes);
  const tube = (pts, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 48, r, 10), mat.gold); m.castShadow = true; return m; };
  const rail = tube([[-5.6, 1.0, -3.08], [-2.5, 3.1, -3.08]], 0.04); fixes.add(rail);
  const grab1 = tube([[1.05, 0.85, 4.1], [1.95, 0.85, 4.1]], 0.035); fixes.add(grab1);
  const grab2 = tube([[3.3, 1.0, 2.88], [5.9, 1.0, 2.88]], 0.035); fixes.add(grab2);
  const ramp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 3, 1), mat.white); ramp.rotation.set(0, 0, Math.PI / 2); ramp.position.set(0.4, 0.04, 1.2); ramp.scale.set(1, 1, 0.5); fixes.add(ramp);
  const mat2 = rbox(1.2, 0.03, 0.7, 0.15, M(0x7cc4a4, { roughness: 1, clearcoat: 0 })); mat2.position.set(3.0, 0.065, 2.4); fixes.add(mat2);
  const threshold = at(box(0.2, 0.14, 1.3, mat.woodDark), 0.4, 0.05, 1.2); root.add(threshold);
  const clutter = new THREE.Group();
  [[0.5, 0.35, 0.4, 0xc9a27a], [0.4, 0.28, 0.35, 0xe8d9c4], [0.35, 0.5, 0.35, 0x9fb9c2]].forEach(([w, h, d, c], i) => clutter.add(at(rbox(w, h, d, 0.05, M(c, { clearcoat: 0 })), i * 0.45, 0.05, (i % 2) * 0.3)));
  root.add(clutter); const cA = new THREE.Vector3(1.0, 0, 0.1), cB = new THREE.Vector3(5.2, 0, -0.5);

  // 위험 표시
  const glow = glowTex();
  const hazards = [[-3.0, 0.08, 0.6], [-3.6, 1.5, -3.1], [0.4, 0.2, 1.2], [3.0, 0.08, 2.4], [1.6, 0.08, -0.4]].map(p => {
    const g = new THREE.Group(); g.position.set(...p);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 48), new THREE.MeshBasicMaterial({ color: C.red, transparent: true }));
    ring.rotation.x = Math.PI / 2;
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: C.red, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); disc.scale.set(1.6, 1.6, 1);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8, 1, true), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.5 })); beam.position.y = 0.7;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: C.red, transparent: true })); dot.position.y = 1.45;
    g.add(ring, disc, beam, dot); root.add(g); return { g, ring, disc, beam, dot };
  });

  // 사람
  // 관절이 있는 사람: 옷·머리·신발, 걷기·한발서기·부축 동작
  const cap = (r, len, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m); x.castShadow = true; return x; };
  const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); x.scale.set(sx, sy, sz); x.castShadow = true; return x; };
  function limb(r1, l1, r2, l2, m1, m2, end) {      // 위팔/허벅지 → 아래팔/정강이 → 손/신발
    const top = new THREE.Group(), u = cap(r1, l1, m1); u.position.y = -l1 / 2 - r1 * 0.4; top.add(u);
    const joint = new THREE.Group(); joint.position.y = -l1 - r1 * 0.6; top.add(joint);
    const d = cap(r2, l2, m2); d.position.y = -l2 / 2 - r2 * 0.4; joint.add(d);
    end.position.y += -l2 - r2 * 0.6; joint.add(end); return { top, joint };
  }
  function person(o) {
    const wear = o.wear, pants = o.pants, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    // 다리
    const shoe = () => { const s = rbox(0.13, 0.08, 0.27, 0.05, o.shoes); s.position.set(0, -0.06, 0.05); return s; };
    const legL = limb(0.078, 0.34, 0.066, 0.32, pants, pants, shoe()), legR = limb(0.078, 0.34, 0.066, 0.32, pants, pants, shoe());
    legL.top.position.set(-0.1, 0.86, 0); legR.top.position.set(0.1, 0.86, 0); g.add(legL.top, legR.top);
    // 몸통
    const torso = new THREE.Group(); torso.position.y = 0.86; body.add(torso);
    const pelvis = ball(0.17, pants, 1.05, 0.62, 0.78); pelvis.position.y = 0.04; torso.add(pelvis);
    const chest = cap(0.165, 0.3, wear); chest.scale.set(1.18, 1, 0.78); chest.position.y = 0.3; torso.add(chest);
    if (o.cardigan) { const v = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 3), o.inner); v.rotation.x = Math.PI; v.position.set(0, 0.5, 0.12); torso.add(v);
      [-0.05, 0.05].forEach(x => { const b = ball(0.012, mat.gold); b.position.set(0, 0.22 + x * 2, 0.135); torso.add(b); }); }
    if (o.badge) { const b = rbox(0.07, 0.09, 0.02, 0.01, mat.white); b.position.set(0.08, 0.36, 0.13); torso.add(b); }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.09, 12), mat.skin); neck.position.y = 0.59; torso.add(neck);
    // 머리
    const head = new THREE.Group(); head.position.y = 0.74; torso.add(head);
    head.add(ball(0.125, mat.skin, 0.95, 1.08, 1));
    [-1, 1].forEach(sx => { const ear = ball(0.025, mat.skin, 0.6, 1, 0.8); ear.position.set(sx * 0.118, -0.005, 0); head.add(ear); });
    const nose = ball(0.018, mat.skin, 1, 1, 1.3); nose.position.set(0, -0.01, 0.125); head.add(nose);
    [-1, 1].forEach(sx => { const eye = ball(0.012, mat.ink); eye.position.set(sx * 0.045, 0.02, 0.112); head.add(eye); });
    const hairM = o.hairMat;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.136, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM); crown.rotation.x = -0.35; crown.position.set(0, 0.012, -0.008); crown.castShadow = true; head.add(crown);
    if (o.bun) { const bun = ball(0.06, hairM); bun.position.set(0, 0.06, -0.13); head.add(bun); }
    if (o.elder) { const back = ball(0.13, hairM, 1, 0.75, 0.9); back.position.set(0, -0.03, -0.035); head.add(back);
      const gl = new THREE.Group(); [-1, 1].forEach(sx => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 20), mat.gold); r.position.set(sx * 0.045, 0.02, 0.122); gl.add(r); });
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), mat.gold); br.rotation.z = Math.PI / 2; br.position.set(0, 0.022, 0.126); gl.add(br); head.add(gl); }
    // 팔
    const hand = () => { const x = ball(0.048, mat.skin, 0.9, 1.1, 0.8); return x; };
    const armL = limb(0.058, 0.24, 0.05, 0.22, wear, o.cardigan ? wear : mat.skin, hand()), armR = limb(0.058, 0.24, 0.05, 0.22, wear, o.cardigan ? wear : mat.skin, hand());
    armL.top.position.set(-0.235, 0.47, 0); armR.top.position.set(0.235, 0.47, 0); armL.top.rotation.z = -0.08; armR.top.rotation.z = 0.08; torso.add(armL.top, armR.top);
    let cane = null;
    if (o.elder) { cane = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 8), mat.gold); cane.position.set(0, -0.83, 0.04); armR.joint.add(cane);
      const grip = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.014, 8, 16, Math.PI), mat.gold); grip.position.set(0, -0.37, 0.04); grip.rotation.y = Math.PI / 2; armR.joint.add(grip); }
    g.userData = { body, torso, head, legL, legR, armL, armR, cane, phase: Math.random() * 6, elder: !!o.elder };
    g.traverse(x => { if (x.isMesh) x.castShadow = true; });
    return g;
  }
  // 동작: walk(0~1) 걷기, lift(0~1) 한발서기, hold(0~1) 부축하는 팔
  function animate(pp, dt, walk, lift = 0, hold = 0, idle = 1) {
    const u = pp.userData; u.phase += dt * 5.2 * walk;
    const s = Math.sin(u.phase), sw = (u.elder ? 0.38 : 0.5) * walk;
    u.legL.top.rotation.x = s * sw - lift * 1.05; u.legR.top.rotation.x = -s * sw;
    u.legL.joint.rotation.x = Math.max(0, -s) * 0.7 * walk + lift * 1.35; u.legR.joint.rotation.x = Math.max(0, s) * 0.7 * walk;
    u.armL.top.rotation.x = -s * sw * 0.8 - lift * 0.2; u.armR.top.rotation.x = s * sw * 0.5 * (u.cane ? 0.6 : 1) - hold * 0.9;
    u.armL.top.rotation.z = -0.08 - lift * 0.55; u.armR.top.rotation.z = 0.08 + lift * 0.55 - hold * 0.35;
    u.armL.joint.rotation.x = -0.15 - walk * 0.15; u.armR.joint.rotation.x = -0.15 - walk * 0.15 - hold * 0.6;
    u.torso.rotation.x = (u.elder ? 0.12 : 0.02) + walk * 0.03; u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.025 * walk;
    u.torso.position.y = 0.86 + u.body.position.y; u.torso.rotation.z = Math.sin(u.phase * 0.5) * 0.02 * walk + lift * Math.sin(performance.now() / 600) * 0.03;
    u.head.rotation.y = Math.sin(performance.now() / 2400 + u.phase) * 0.25 * idle * (1 - walk);
  }
  const elder = person({ elder: true, wear: M(0xe9dcc7, { roughness: 0.85, clearcoat: 0 }), inner: M(0xffffff), cardigan: true, pants: M(0x7d8790, { roughness: 0.8, clearcoat: 0 }), shoes: M(0x6b4a33, { roughness: 0.5 }), hairMat: M(0xe8e8ec, { roughness: 0.6, clearcoat: 0.2 }) });
  root.add(elder);
  const staffOpts = (c) => ({ wear: M(c, { roughness: 0.7, clearcoat: 0 }), pants: M(c, { roughness: 0.7, clearcoat: 0 }), shoes: M(0xffffff, { roughness: 0.4 }), hairMat: M(0x3b2a20, { roughness: 0.55, clearcoat: 0.3 }), bun: true, badge: true });
  const helper = person(staffOpts(0x1f8a9e)); root.add(helper);
  const crowd = new THREE.Group(); root.add(crowd);
  for (let i = 0; i < 9; i++) {
    const a = -0.95 + i * 0.24, o = staffOpts([0x1f8a9e, 0x2f6f86, 0x5aa6b5][i % 3]); if (i % 2) { o.bun = false; o.hairMat = M(0x241913, { roughness: 0.6 }); }
    const p = person(o); p.position.set(Math.sin(a) * 9.4, 0, Math.cos(a) * 9.4 - 2.2); p.lookAt(0, 0, -2.2); p.scale.setScalar(0.95); crowd.add(p);
  }
  const crowdRing = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.03, 8, 160, 2.3), new THREE.MeshBasicMaterial({ color: C.gold, transparent: true }));
  crowdRing.rotation.x = Math.PI / 2; crowdRing.rotation.z = Math.PI / 2 - 1.15 + 0.15; crowdRing.position.set(0, -0.55, -2.2); crowd.add(crowdRing);
  // 측정용 휴대폰
  const phone = new THREE.Group();
  phone.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8), mat.ink), 0, 0.55, 0));
  phone.add(at(rbox(0.32, 0.56, 0.05, 0.05, mat.ink), 0, 1.05, 0));
  root.add(at(phone, -0.35, 0.04, 0.3, -0.96));
  // 스캔 고리
  const scans = [0, 1, 2].map(i => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = Math.PI / 2; root.add(m); return m;
  });

  // 안전한 길
  const pathPts = [[-3.0, 1.9], [-1.0, 2.7], [1.1, 1.3], [2.6, 2.6], [3.6, 1.5], [1.2, 0.7], [1.4, -1.4], [-0.7, 0.2], [-2.0, 0.4]].map(([x, z]) => new THREE.Vector3(x, 0.1, z));
  const path = new THREE.CatmullRomCurve3(pathPts, true, 'centripetal');
  const pathMesh = new THREE.Mesh(new THREE.TubeGeometry(path, 240, 0.035, 8, true), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  root.add(pathMesh);
  const sparks = [0, 1, 2, 3, 4].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: C.accent, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(0.5, 0.5, 1); root.add(s); return s; });

  // 떠다니는 빛 알갱이
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 360 }, (_, i) => (i % 3 === 1 ? Math.random() * 7 : (Math.random() - 0.5) * 22)), 3)),
    new THREE.PointsMaterial({ map: glow, size: 0.16, color: dark ? 0x9fe6ff : 0xb5dbe6, transparent: true, opacity: dark ? 0.8 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  root.add(dust);

  // 상태
  let target = STATES[opt.state || 'hero'];
  const cur = { fix: 1, haz: 1, walk: 1, scan: 0, staff: 0, crowd: 0, path: 1 };
  Object.keys(cur).forEach(k => cur[k] = target[k] < 0 ? 0 : target[k]);
  const camCur = { az: target.cam[0], el: target.cam[1], d: target.cam[2], t: new THREE.Vector3(...target.tgt) };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  const red = new THREE.Color(C.red), green = new THREE.Color(C.green), tmp = new THREE.Color();
  let visible = true, last = performance.now(), t = 0, walkU = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) last = performance.now(); }, { threshold: 0.01 }).observe(canvas);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w / h < 0.9 ? 42 : 30; cam.updateProjectionMatrix();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt * (reduce ? 0.3 : 1);
    resize();
    const k = 1 - Math.pow(0.02, dt);
    for (const key in cur) {
      let v = target[key];
      if (key === 'fix' && v < 0) v = (Math.sin(t * 0.9) * 0.5 + 0.5) > 0.5 ? 1 : 0;
      cur[key] += (v - cur[key]) * (key === 'fix' && target.fix < 0 ? 1 - Math.pow(0.12, dt) : k);
    }
    // 카메라
    mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
    camCur.az += (target.cam[0] - camCur.az) * k; camCur.el += (target.cam[1] - camCur.el) * k; camCur.d += (target.cam[2] - camCur.d) * k;
    const sh = cam.aspect > 1.15 ? (target.shift || 0) : 0;
    if (target.follow) tmpV.set(elder.position.x, 0.9, elder.position.z); else tmpV.set(target.tgt[0] - Math.cos(target.cam[0]) * sh, target.tgt[1], target.tgt[2] + Math.sin(target.cam[0]) * sh);
    camCur.t.lerp(tmpV, target.follow ? 1 - Math.pow(0.3, dt) : k);
    const az = camCur.az + Math.sin(t * 0.12) * 0.08 + mouse.sx * 0.35, el = camCur.el - mouse.sy * 0.12;
    cam.position.set(camCur.t.x + Math.sin(az) * Math.cos(el) * camCur.d, camCur.t.y + Math.sin(el) * camCur.d, camCur.t.z + Math.cos(az) * Math.cos(el) * camCur.d);
    cam.lookAt(camCur.t);

    // 고침
    const f = cur.fix;
    rail.scale.setScalar(Math.max(f, 0.001)); grab1.scale.set(Math.max(f, 0.001), 1, 1); grab2.scale.set(Math.max(f, 0.001), 1, 1);
    rail.visible = grab1.visible = grab2.visible = f > 0.02;
    ramp.scale.set(1, Math.max(f, 0.01), 0.5); mat2.scale.set(f || 0.001, 1, f || 0.001); mat2.visible = f > 0.02;
    threshold.scale.y = 1 - f * 0.85;
    clutter.position.lerpVectors(cA, cB, f); clutter.scale.setScalar(1 - f * 0.25);
    rug.rotation.y = (1 - f) * 0.32; rug.position.x = -3.2 + (1 - f) * 0.35;
    lamp.intensity = f * 9; shadeMat.emissiveIntensity = f * 1.4; footLights.forEach(m => m.material.emissiveIntensity = f * 2.2);

    // 위험 표시
    tmp.copy(red).lerp(green, f);
    hazards.forEach((h, i) => {
      const p = 1 + Math.sin(t * 3 + i) * 0.12 * (1 - f);
      h.g.visible = cur.haz > 0.02; h.g.scale.setScalar(cur.haz * p);
      [h.ring, h.beam, h.dot].forEach(m => { m.material.color.copy(tmp); m.material.opacity = cur.haz * (m === h.beam ? 0.45 : 1); });
      h.disc.material.color.copy(tmp); h.disc.material.opacity = cur.haz * 0.75;
      h.dot.position.y = 1.45 + Math.sin(t * 2 + i) * 0.08;
    });

    // 걷기
    if (cur.walk > 0.5) walkU = (walkU + dt * 0.018) % 1;
    const standPos = new THREE.Vector3(-1.6, 0.06, 1.2);
    const wp = path.getPointAt(walkU), wt = path.getTangentAt(walkU);
    elder.position.lerpVectors(standPos, wp.setY(0.06), cur.walk);
    const yaw = Math.atan2(wt.x, wt.z) * cur.walk + (1 - cur.walk) * 0.55;
    elder.rotation.y = yaw + (1 - cur.walk) * 0.35;
    animate(elder, dt, cur.walk * (reduce ? 0.4 : 1), cur.scan);
    // 도우미
    const side = new THREE.Vector3(wt.z, 0, -wt.x).normalize().multiplyScalar(-0.62);
    helper.visible = cur.staff > 0.02; helper.scale.setScalar(Math.max(cur.staff, 0.001));
    helper.position.copy(elder.position).add(side); helper.rotation.y = elder.rotation.y;
    if (cur.crowd > 0.5) { helper.position.set(-0.4, 0.06, 2.3); helper.rotation.y = 0.2; }
    animate(helper, dt, cur.crowd > 0.5 ? 0 : cur.walk, 0, cur.crowd > 0.5 ? 0 : cur.staff);
    crowd.children.forEach(p => { if (p.isGroup) animate(p, dt, 0); });
    crowd.visible = cur.crowd > 0.02; crowd.children.forEach((p, i) => { if (p.isGroup) p.scale.setScalar(0.9 * Math.min(1, Math.max(0.001, cur.crowd * 1.6 - i * 0.06))); });
    crowdRing.material.opacity = cur.crowd;
    // 측정
    phone.visible = cur.scan > 0.05; phone.scale.setScalar(Math.max(cur.scan, 0.001));
    scans.forEach((s, i) => {
      const u = (t * 0.45 + i / 3) % 1; s.visible = cur.scan > 0.02;
      s.position.set(elder.position.x, 0.1 + u * 1.7, elder.position.z); s.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.25);
      s.material.opacity = cur.scan * Math.sin(u * Math.PI);
    });
    // 길
    pathMesh.visible = cur.path > 0.02; pathMesh.material.opacity = 0.55 * cur.path;
    sparks.forEach((s, i) => { const u = (t * 0.06 + i / 5) % 1; s.position.copy(path.getPointAt(u)); s.material.opacity = cur.path; s.visible = cur.path > 0.02; });
    dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.15;

    renderer.render(scene, cam);
  }
  const tmpV = new THREE.Vector3();
  requestAnimationFrame(frame);

  return { setState(name) { if (STATES[name]) target = STATES[name]; } };
}

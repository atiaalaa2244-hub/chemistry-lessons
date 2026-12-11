// المشاهد ثلاثية الأبعاد: خلفية الجزيئات + المعمل الافتراضي
import * as THREE from 'three';
import { OrbitControls } from '../assets/vendor/OrbitControls.js';

const LAB = window.LAB;

/* ================= HERO: floating molecules ================= */
(function hero() {
  const canvas = document.getElementById('heroCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  cam.position.set(0, 0, 14);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(5, 6, 8); scene.add(dl);
  const pl = new THREE.PointLight(0x2ee6c9, 40, 30); pl.position.set(-6, -3, 6); scene.add(pl);

  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.15 });
  const sph = new THREE.SphereGeometry(1, 32, 32);
  const M = { N: mat(0x4aa8ff), O: mat(0xff5d6c), C: mat(0x3a3f4a), H: mat(0xf1f5f9) };
  function atom(el, r, x) { const m = new THREE.Mesh(sph, M[el]); m.scale.setScalar(r); m.position.x = x; return m; }
  const kinds = [
    () => [atom('N', .42, -.36), atom('N', .42, .36)],
    () => [atom('O', .40, -.34), atom('O', .40, .34)],
    () => [atom('O', .36, -.68), atom('C', .40, 0), atom('O', .36, .68)],
    () => { const o = atom('O', .40, 0); const h1 = atom('H', .24, .38); h1.position.y = -.3; const h2 = atom('H', .24, -.38); h2.position.y = -.3; return [o, h1, h2]; }
  ];
  const mols = [];
  for (let i = 0; i < 46; i++) {
    const g = new THREE.Group();
    kinds[i % 4]().forEach(a => g.add(a));
    g.position.set((Math.random() - .5) * 26, (Math.random() - .5) * 14, (Math.random() - .5) * 10 - 2);
    g.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    g.userData = { v: new THREE.Vector3((Math.random() - .5) * .8, (Math.random() - .5) * .8, (Math.random() - .5) * .4), r: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(.6) };
    scene.add(g); mols.push(g);
  }
  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  const clock = new THREE.Clock(); let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), .05);
    mols.forEach(m => {
      m.position.addScaledVector(m.userData.v, dt);
      m.rotation.x += m.userData.r.x * dt; m.rotation.y += m.userData.r.y * dt;
      ['x', 'y'].forEach((k, i) => { const lim = i ? 8 : 14; if (Math.abs(m.position[k]) > lim) m.userData.v[k] *= -1; });
      if (Math.abs(m.position.z + 2) > 6) m.userData.v.z *= -1;
    });
    cam.position.x += (mx * 2 - cam.position.x) * .03; cam.position.y += (-my * 1.5 - cam.position.y) * .03; cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  })();
})();

/* ================= LAB: piston cylinder ================= */
(function lab() {
  const canvas = document.getElementById('labCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  cam.position.set(5.4, 4.2, 7.2);
  const controls = new OrbitControls(cam, canvas);
  controls.target.set(0, 1.6, 0); controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 4; controls.maxDistance = 12; controls.maxPolarAngle = Math.PI * .55;
  controls.autoRotate = true; controls.autoRotateSpeed = .6;
  canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; });

  scene.add(new THREE.AmbientLight(0xffffff, .5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 5); scene.add(key);
  const rim = new THREE.PointLight(0x2ee6c9, 25, 20); rim.position.set(-4, 3, -3); scene.add(rim);

  // floor grid
  const grid = new THREE.GridHelper(10, 20, 0x22436b, 0x16304f); grid.position.y = -0.36; scene.add(grid);

  const RAD = 1, H_MAX = 3.4;
  // glass cylinder
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(RAD + .04, RAD + .04, H_MAX, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: .16, roughness: .05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = H_MAX / 2; scene.add(glass);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x8cc8ff, emissive: 0x1a4a7a, metalness: .4, roughness: .3 });
  [0, H_MAX].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(RAD + .05, .035, 12, 64), edgeMat); r.rotation.x = Math.PI / 2; r.position.y = y; scene.add(r); });
  // volume marks
  for (let v = 0.5; v <= 4.01; v += 0.5) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.18, .015, .015), edgeMat);
    m.position.set(RAD + .1, v * .8, 0); scene.add(m);
  }

  // base + heater
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RAD + .35, RAD + .45, .3, 64), new THREE.MeshStandardMaterial({ color: 0x1f2a3a, metalness: .6, roughness: .4 }));
  base.position.y = -.2; scene.add(base);
  const heaterMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xff5500, emissiveIntensity: 0 });
  const heater = new THREE.Mesh(new THREE.TorusGeometry(.65, .06, 12, 48), heaterMat); heater.rotation.x = Math.PI / 2; heater.position.y = -.03; scene.add(heater);
  const heater2 = new THREE.Mesh(new THREE.TorusGeometry(.35, .06, 12, 48), heaterMat); heater2.rotation.x = Math.PI / 2; heater2.position.y = -.03; scene.add(heater2);
  const heatLight = new THREE.PointLight(0xff6a00, 0, 4); heatLight.position.y = .3; scene.add(heatLight);

  // piston
  const metal = new THREE.MeshStandardMaterial({ color: 0xc7d2e0, metalness: .85, roughness: .25 });
  const piston = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(RAD - .01, RAD - .01, .16, 64), metal); piston.add(disc);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(RAD - .02, .03, 10, 64), new THREE.MeshStandardMaterial({ color: 0x111827 })); seal.rotation.x = Math.PI / 2; piston.add(seal);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 3, 24), metal); rod.position.y = 1.5; piston.add(rod);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .1, 32), metal); handle.position.y = 3; piston.add(handle);
  scene.add(piston);
  // lock indicator (for constant V)
  const lockMat = new THREE.MeshStandardMaterial({ color: 0xffb547, emissive: 0x7a4a00 });
  const clamps = [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.BoxGeometry(.22, .1, .3), lockMat); c.position.x = s * (RAD + .12); piston.add(c); return c; });

  // particles
  const N = LAB.N, pGeo = new THREE.SphereGeometry(LAB.rad, 16, 16);
  const pMat = new THREE.MeshStandardMaterial({ roughness: .25, metalness: .1, emissive: 0x000000 });
  const inst = new THREE.InstancedMesh(pGeo, pMat, N); scene.add(inst);
  const dummy = new THREE.Object3D(), col = new THREE.Color(), cold = new THREE.Color(0x4aa8ff), hot = new THREE.Color(0xff4d5e);
  // tracked particle + trail
  const tracked = new THREE.Mesh(new THREE.SphereGeometry(LAB.rad * 1.6, 20, 20), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb547, emissiveIntensity: .8 }));
  scene.add(tracked);
  const TRAIL = 90, trailPos = new Float32Array(TRAIL * 3);
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xffe066, transparent: true, opacity: .8 })); scene.add(trail);
  trail.frustumCulled = false;
  let trailFilled = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock();
  window.THREE_OK = true;

  (function loop() {
    requestAnimationFrame(loop);
    const dt = clock.getDelta();
    if (!visible) return;
    LAB.step(dt);
    const k = Math.max(0, Math.min(1, (LAB.T - 150) / 450));
    col.copy(cold).lerp(hot, k); pMat.color.copy(col); pMat.emissive.copy(col).multiplyScalar(.25);
    const ps = LAB.particles;
    for (let i = 0; i < N; i++) { dummy.position.set(ps[i].x, ps[i].y, ps[i].z); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); }
    inst.instanceMatrix.needsUpdate = true;
    piston.position.y = LAB.h + .08;
    clamps.forEach(c => { c.visible = LAB.mode === 'gay'; });
    const heat = Math.max(0, (LAB.T - 280) / 320);
    heaterMat.emissiveIntensity = heat * 2.2; heatLight.intensity = heat * 6;
    heaterMat.emissive.setHex(LAB.T < 260 ? 0x2aa0ff : 0xff5500);
    if (LAB.T < 260) { heaterMat.emissiveIntensity = (260 - LAB.T) / 110 * 1.2; }

    tracked.visible = trail.visible = LAB.track;
    if (LAB.track) {
      const p = ps[0]; tracked.position.set(p.x, p.y, p.z);
      trailPos.copyWithin(3, 0, (TRAIL - 1) * 3); trailPos[0] = p.x; trailPos[1] = p.y; trailPos[2] = p.z;
      trailFilled = Math.min(TRAIL, trailFilled + 1); trailGeo.setDrawRange(0, trailFilled); trailGeo.attributes.position.needsUpdate = true;
    } else trailFilled = 0;

    controls.update();
    renderer.render(scene, cam);
  })();
})();

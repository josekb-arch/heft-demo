import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.min.js';
const host = document.getElementById('three');
const slider = document.getElementById('explode');
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  host.classList.add('ready');
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cbb5, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(30, 60, 20); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe2c8, 0.6); fill.position.set(-40, 20, -10); scene.add(fill);
  const palette = [0xffffff, 0xF6C744, 0xF35D20, 0xffffff, 0xF7A23B];
  const group = new THREE.Group(); scene.add(group);
  const floors = [];
  // [x, z, width, depth, floors, colour offset]
  const towers = [[0, 0, 7, 7, 30, 0], [-12, 6, 6, 6, 14, 2], [11, -5, 6, 8, 20, 1], [-9, -11, 5, 5, 9, 3], [13, 9, 5, 5, 11, 4], [3, 14, 6, 5, 7, 2]];
  const H = 0.9;
  towers.forEach(([x, z, w, d, n, off]) => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.BoxGeometry(w, H * 0.86, d);
      const c = palette[(Math.floor(i / 3) + off) % palette.length];
      const m = new THREE.MeshLambertMaterial({ color: c });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, i * H + H / 2, z);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x8a7f70, transparent: true, opacity: 0.35 }));
      mesh.add(e);
      mesh.userData = { i, base: i * H + H / 2, n };
      group.add(mesh); floors.push(mesh);
      // window band
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, H * 0.22, d + 0.02), new THREE.MeshLambertMaterial({ color: 0x3a3f46 }));
      band.position.y = H * 0.1; mesh.add(band);
    }
  });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(46, 0.4, 42), new THREE.MeshLambertMaterial({ color: 0xebe3d6 }));
  ground.position.y = -0.2; group.add(ground);

  const iso = new THREE.Vector3(1, 0.82, 1).normalize();
  let tx = 0, ty = 0, rx = 0, ry = 0, explode = 0, target = 0;
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false);
    const a = w / h, view = a < 1 ? 34 / a : 34;
    cam.left = -view * a / 2; cam.right = view * a / 2; cam.top = view / 2; cam.bottom = -view / 2; cam.updateProjectionMatrix();
  }
  function frame() {
    explode += (target - explode) * 0.12; rx += (tx - rx) * 0.08; ry += (ty - ry) * 0.08;
    floors.forEach(f => { f.position.y = f.userData.base + f.userData.i * explode * 1.1; });
    const ang = Math.PI / 4 + rx * 0.5;
    cam.position.set(Math.sin(ang) * 80, 60 + ry * 12 + explode * 6, Math.cos(ang) * 80);
    cam.lookAt(0, 12 + explode * 9, 0);
    renderer.render(scene, cam);
  }
  let running = false;
  function loop() { if (!running) return; frame(); requestAnimationFrame(loop); }
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !running) { running = true; loop(); } else if (!v) running = false; }).observe(host);
  slider.addEventListener('input', () => { target = slider.value / 100; });
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; });
  host.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  window.addEventListener('resize', resize); resize(); frame();
} catch (err) {
  host.classList.remove('ready');
  if (slider) slider.closest('.slider').style.display = 'none';
}

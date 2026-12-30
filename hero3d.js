/* EntaBrain 3D hero — three.js сцена за началната страница на сайта.
   Един файл, без външни заявки: триъгълници, монети, частици и звук се правят в браузъра.
   Пауза при скрит таб / извън екрана; уважава prefers-reduced-motion. */
(() => {
  const canvas = document.getElementById('hero3d');
  if (!canvas || !window.THREE) return;

  const stage = canvas.parentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.5, 7.8);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xbfa8ff, 0x120b26, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 6, 5);
  scene.add(key);
  const magenta = new THREE.PointLight(0xff4fd8, 80, 0, 2);
  magenta.position.set(-4, -2, 3);
  scene.add(magenta);
  const cyan = new THREE.PointLight(0x49d3ff, 80, 0, 2);
  cyan.position.set(4, 2, -2);
  scene.add(cyan);

  // ---------- stars ----------
  const stars = (() => {
    const n = 650;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const r = 12 + Math.random() * 20;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.7;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      c.setHSL(0.72 + Math.random() * 0.18, 0.7, 0.6 + Math.random() * 0.3);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.085, vertexColors: true, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    scene.add(p);
    return p;
  })();

  // ---------- world ----------
  const world = new THREE.Group();
  scene.add(world);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x6b3cff, emissive: 0x7a3bff, emissiveIntensity: 0.85,
    roughness: 0.35, metalness: 0.15, flatShading: true,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.22, 2), coreMat);
  world.add(core);

  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.52, 1),
    new THREE.MeshBasicMaterial({ color: 0xb794ff, wireframe: true, transparent: true, opacity: 0.3 })
  );
  world.add(shell);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 40, 40),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(0x9d6bff) }, uPulse: { value: 1 } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uPulse;
        varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.4);
          gl_FragColor = vec4(uColor * f * 1.35 * uPulse, f * 0.8);
        }`,
    })
  );
  world.add(halo);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.011, 10, 120),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.42 })
  );
  ring.rotation.x = Math.PI * 0.42;
  world.add(ring);

  // ---------- coins ----------
  const coinTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    const g = x.createRadialGradient(128, 110, 20, 128, 128, 130);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#ffd23f'); g.addColorStop(1, '#d98a00');
    x.fillStyle = g; x.beginPath(); x.arc(128, 128, 118, 0, Math.PI * 2); x.fill();
    x.lineWidth = 12; x.strokeStyle = 'rgba(120,70,0,.55)';
    x.beginPath(); x.arc(128, 128, 100, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(110,60,0,.85)';
    x.font = 'bold 150px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('?', 128, 138);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const coinGeom = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 24);
  const coinSide = new THREE.MeshStandardMaterial({ color: 0xffc93c, metalness: 0.9, roughness: 0.25, emissive: 0x6b4400, emissiveIntensity: 0.5 });
  const coinFace = new THREE.MeshStandardMaterial({ map: coinTex, metalness: 0.55, roughness: 0.35, emissive: 0x3a2600, emissiveIntensity: 0.35 });
  const coinMats = [coinSide, coinFace, coinFace];

  const coins = [];
  const COIN_N = 12;
  for (let i = 0; i < COIN_N; i++) {
    const mesh = new THREE.Mesh(coinGeom, coinMats);
    mesh.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.add(mesh);
    world.add(holder);
    coins.push({
      holder, mesh,
      radius: 1.95 + (i % 3) * 0.3,
      speed: 0.22 + (i % 5) * 0.05,
      phase: (i / COIN_N) * Math.PI * 2,
      tilt: ((i % 4) - 1.5) * 0.2,
      alive: true, timer: 0,
    });
  }

  // ---------- particle burst ----------
  const BURST_N = 70;
  const burstGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array(BURST_N * 3);
  const bVel = [];
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const burst = new THREE.Points(burstGeo, new THREE.PointsMaterial({
    color: 0xffd166, size: 0.1, transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  burst.visible = false;
  scene.add(burst);
  let burstT = -1;

  function spawnBurst(p) {
    for (let i = 0; i < BURST_N; i++) {
      bPos[i * 3] = p.x; bPos[i * 3 + 1] = p.y; bPos[i * 3 + 2] = p.z;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const sp = 0.8 + Math.random() * 2.2;
      bVel[i] = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(sp);
    }
    burstGeo.attributes.position.needsUpdate = true;
    burst.material.opacity = 0.95;
    burst.visible = true;
    burstT = 0;
  }

  // ---------- sound (quiet, only after a click — never on load) ----------
  let actx = null;
  function chime(step) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime;
      [0, 4, 7].forEach((semi, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle';
        o.frequency.value = 523.25 * Math.pow(2, (semi + step * 2) / 12);
        g.gain.setValueAtTime(0.0001, t + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.09, t + i * 0.045 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.045 + 0.32);
        o.connect(g); g.connect(actx.destination);
        o.start(t + i * 0.045); o.stop(t + i * 0.045 + 0.36);
      });
    } catch (e) { /* без звук — сцената пак работи */ }
  }

  // ---------- pointer ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  let targetRotY = 0, targetRotX = 0;
  let score = 0;
  const hint = document.getElementById('hero3d-hint');
  const counter = document.getElementById('hero3d-coins');

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    targetRotY += dx * 0.006;
    targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.004, -0.8, 0.8);
  });
  canvas.addEventListener('pointerup', (e) => {
    dragging = false;
    canvas.classList.remove('dragging');
    if (moved < 6) tryCoinHit(e);
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; canvas.classList.remove('dragging'); });

  function tryCoinHit(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const meshes = coins.filter(c => c.alive).map(c => c.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return;
    const coin = coins.find(c => c.mesh === hits[0].object);
    if (!coin || !coin.alive) return;
    coin.alive = false; coin.timer = 0; coin.holder.visible = false;
    score++;
    if (counter) counter.textContent = '🪙 ' + score;
    const p = new THREE.Vector3();
    hits[0].object.getWorldPosition(p);
    spawnBurst(p);
    chime(Math.min(score % 6, 5));
  }

  // ---------- size ----------
  function resize() {
    const w = stage.clientWidth || 480;
    const h = stage.clientHeight || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);

  // ---------- visibility: спира да рисува, когато не се вижда ----------
  let onScreen = true;
  if (window.IntersectionObserver) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(canvas);
  }

  // ---------- loop ----------
  const clock = new THREE.Clock();
  let t = 0, raf = 0, lastFrame = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !onScreen) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;

    if (!dragging) targetRotY += dt * 0.16;
    world.rotation.y = THREE.MathUtils.damp(world.rotation.y, targetRotY, 7, dt);
    world.rotation.x = THREE.MathUtils.damp(world.rotation.x, targetRotX + Math.sin(t * 0.5) * 0.05, 7, dt);

    const pulse = 1 + Math.sin(t * 1.8) * 0.05;
    core.scale.setScalar(pulse);
    shell.rotation.y -= dt * 0.25;
    shell.rotation.x += dt * 0.12;
    halo.material.uniforms.uPulse.value = 0.9 + Math.sin(t * 1.8) * 0.18;
    coreMat.emissiveIntensity = 0.75 + Math.sin(t * 1.8) * 0.2;
    ring.rotation.z += dt * 0.25;

    for (const c of coins) {
      if (!c.alive) {
        c.timer += dt;
        if (c.timer > 2.2) { c.alive = true; c.holder.visible = true; }
        continue;
      }
      const a = t * c.speed + c.phase;
      c.holder.position.set(Math.cos(a) * c.radius, Math.sin(a * 1.3) * 0.85 + c.tilt, Math.sin(a) * c.radius);
      c.mesh.rotation.y += dt * 2.2;
    }

    if (burstT >= 0) {
      burstT += dt;
      const life = 1.1;
      for (let i = 0; i < BURST_N; i++) {
        const v = bVel[i];
        v.y -= 2.2 * dt;
        bPos[i * 3] += v.x * dt;
        bPos[i * 3 + 1] += v.y * dt;
        bPos[i * 3 + 2] += v.z * dt;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burst.material.opacity = Math.max(0, 0.95 * (1 - burstT / life));
      if (burstT > life) { burstT = -1; burst.visible = false; }
    }

    stars.rotation.y += dt * 0.012;

    camera.position.y = 0.5 + Math.sin(t * 0.4) * 0.1;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  // prefers-reduced-motion: рисуваме една неподвижна картинка и спираме
  if (reduced) {
    world.rotation.y = 0.6;
    for (const c of coins) {
      const a = c.phase;
      c.holder.position.set(Math.cos(a) * c.radius, Math.sin(a * 1.3) * 0.85 + c.tilt, Math.sin(a) * c.radius);
    }
    renderer.render(scene, camera);
    raf = 0;
  } else {
    frame();
  }

  // при връщане към таба — нулираме часовника, за да няма скок
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { clock.getDelta(); }
  });
})();

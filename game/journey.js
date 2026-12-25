// ══════════════════════════════════════════════════════════════════
//  ทางเดินแห่งใจ — ฉาก 3D มุมมองด้านบน สำหรับเกมประเมินตัวเอง (2Q · 9Q · 8Q)
//  ผู้เล่นเดินตามทาง ไปหาโคมไฟทีละดวง (1 ดวง = 1 คำถาม)
//  โซน 1 ประตูทางเข้า (2Q) → ประตูกั้น → โซน 2 สะพานกลางหมอก (9Q) → ประตูกั้น → โซน 3 ประภาคาร (8Q)
//  หน้าเว็บ (pages/selfcheck.html) เป็นผู้คุมคำถาม คะแนน และเส้นทาง — ไฟล์นี้ดูแลเฉพาะโลกและการเดิน
// ══════════════════════════════════════════════════════════════════
import * as THREE from 'three'

// ── เส้นทาง: แกน z ไปทางเหนือ (ค่าลบ) คดเคี้ยวตาม sin ──
export const pathX = z => Math.sin(z * 0.07) * 6 + Math.sin(z * 0.023) * 3
const LANTERN_Z = [
  -10, -22, // 2Q
  -40, -48, -56, -64, -70, -84, -92, -100, -107, // 9Q
  -123, -130, -137, -144, -151, -158, -165, -172, // 8Q
]
export const ZONE_OF = i => (i < 2 ? 0 : i < 11 ? 1 : 2)
const GATE_Z = [-31, -115]
const RIVER = [-80, -74] // ช่วงแม่น้ำ (ข้ามได้เฉพาะบนสะพาน)
const END_Z = -186
const ZONES = [
  { name: 'ประตูทางเข้า · 2Q', z: -3, fog: 0x9fb3c8, sky: 0xbcd0e2, dens: 0.02, grass: 0x7fae7a },
  { name: 'สะพานกลางหมอก · 9Q', z: -36, fog: 0x8d9bb0, sky: 0xa3b1c4, dens: 0.045, grass: 0x6c8f78 },
  { name: 'ประภาคาร · 8Q', z: -119, fog: 0xa9bfd6, sky: 0xc5d6e6, dens: 0.026, grass: 0x8fa77d },
]

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000 } }

function label(text, bg = '#2b4a68e6', fg = '#fff', scale = 1) {
  const c = document.createElement('canvas'), x = c.getContext('2d')
  const font = '700 40px Prompt, "Noto Sans Thai", sans-serif'
  x.font = font
  const w = Math.ceil(x.measureText(text).width) + 48
  c.width = w; c.height = 68
  x.font = font; x.fillStyle = bg
  x.beginPath(); x.roundRect(0, 4, w, 60, 30); x.fill()
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 36)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }))
  s.scale.set(w / 68 * 1.1 * scale, 1.1 * scale, 1)
  return s
}

function noiseTex(base, vary, size = 128, rep = 40) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, size, size)
  const R = rng(7)
  for (let i = 0; i < size * size / 6; i++) { x.fillStyle = vary[Math.floor(R() * vary.length)]; x.globalAlpha = 0.25 + R() * 0.3; x.fillRect(R() * size, R() * size, 2, 2) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function createJourney(stage, hooks = {}) {
  const IS_TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.domElement.className = 'jr-canvas'
  stage.prepend(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(ZONES[0].sky)
  scene.fog = new THREE.FogExp2(ZONES[0].fog, ZONES[0].dens)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 300)

  const hemi = new THREE.HemisphereLight(0xeef4ff, 0x56704f, 0.9); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.castShadow = true; sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 })
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })
  const R = rng(20261224)

  // ── พื้น / ทาง / แม่น้ำ / ทะเล ──
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), mat(0xffffff, { map: noiseTex('#7fae7a', ['#6f9e6b', '#8cbc86', '#5f8d5d']) }))
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0, -90); grass.receiveShadow = true; scene.add(grass)
  {
    // แถบทางเดิน (ribbon) ตามเส้นโค้ง
    const pts = [], idx = []
    let n = 0
    for (let z = 12; z >= END_Z - 4; z -= 1) {
      const x = pathX(z), w = z < RIVER[1] && z > RIVER[0] ? 1.1 : 1.9
      pts.push(x - w, 0.02, z, x + w, 0.02, z)
      if (n) idx.push((n - 1) * 2, n * 2, (n - 1) * 2 + 1, (n - 1) * 2 + 1, n * 2, n * 2 + 1)
      n++
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals()
    const uv = []; for (let i = 0; i < n; i++) uv.push(0, i / 3, 1, i / 3)
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    const p = new THREE.Mesh(g, mat(0xffffff, { map: noiseTex('#e2d3b3', ['#d4c29c', '#ecdfc4', '#c9b58c'], 64, 1) }))
    p.receiveShadow = true; scene.add(p)
  }
  const waterTex = noiseTex('#5b97bf', ['#78b0d4', '#4c87ae', '#9ccbe6'], 128, 8)
  const river = new THREE.Mesh(new THREE.PlaneGeometry(260, RIVER[1] - RIVER[0] + 2), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 }))
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.04, (RIVER[0] + RIVER[1]) / 2); scene.add(river)
  {
    // สะพานไม้ + ราว
    const zc = (RIVER[0] + RIVER[1]) / 2, x = pathX(zc), len = RIVER[1] - RIVER[0] + 4
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, len), mat(0x9b7653)); deck.position.set(x, 0.22, zc); deck.castShadow = deck.receiveShadow = true; scene.add(deck)
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), mat(0x7a5a3e)); rail.position.set(x + s * 1.35, 1.0, zc); scene.add(rail)
      for (let k = 0; k <= 4; k++) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), mat(0x7a5a3e)); post.position.set(x + s * 1.35, 0.6, zc - len / 2 + k * len / 4); post.castShadow = true; scene.add(post) }
    }
  }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.2, color: 0x9fd0ec, transparent: true, opacity: 0.95 }))
  sea.rotation.x = -Math.PI / 2; sea.position.set(70, 0.05, -160); scene.add(sea)
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(40, 90), mat(0xf0e0b8)); sand.rotation.x = -Math.PI / 2; sand.position.set(26, 0.03, -160); sand.receiveShadow = true; scene.add(sand)

  // ── ต้นไม้ (instanced) นอกทางเดิน ──
  {
    const spots = []
    for (let i = 0; i < 520; i++) {
      const z = 14 - R() * 205, side = R() < 0.5 ? -1 : 1
      const x = pathX(z) + side * (10 + R() * 34)
      if (z < RIVER[1] + 1.5 && z > RIVER[0] - 1.5) continue
      if (x > 8 && z < -118) continue // ชายหาด/ทะเล
      spots.push({ x, z, s: 0.8 + R() * 0.9, zone: z > GATE_Z[0] ? 0 : z > GATE_Z[1] ? 1 : 2 })
    }
    const trunkG = new THREE.CylinderGeometry(0.18, 0.26, 1.4, 6), leafG = new THREE.ConeGeometry(1.4, 3, 7), leafG2 = new THREE.SphereGeometry(1.3, 8, 6)
    const trunks = new THREE.InstancedMesh(trunkG, mat(0x6b4f35), spots.length)
    const pines = new THREE.InstancedMesh(leafG, mat(0xffffff), spots.length)
    const rounds = new THREE.InstancedMesh(leafG2, mat(0xffffff), spots.length)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color()
    const cols = [[0x4f8a4a, 0x5e9b52, 0x3f7a45], [0x4a6b63, 0x56786c, 0x3e5d58], [0x5f9150, 0x70a05c, 0x4f8247]]
    let np = 0, nr = 0
    spots.forEach((p, i) => {
      sc.setScalar(p.s); v.set(p.x, 0.7 * p.s, p.z); m.compose(v, q, sc); trunks.setMatrixAt(i, m)
      col.setHex(cols[p.zone][Math.floor(R() * 3)])
      if (p.zone === 1 || R() < 0.5) { v.set(p.x, 2.6 * p.s, p.z); m.compose(v, q, sc); pines.setMatrixAt(np, m); pines.setColorAt(np++, col) }
      else { v.set(p.x, 2.4 * p.s, p.z); m.compose(v, q, sc); rounds.setMatrixAt(nr, m); rounds.setColorAt(nr++, col) }
    })
    pines.count = np; rounds.count = nr
    for (const o of [trunks, pines, rounds]) { o.castShadow = true; scene.add(o) }
  }
  // ดอกไม้เล็กๆ ริมทาง
  {
    const g = new THREE.SphereGeometry(0.16, 6, 4), n = 260
    const fl = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n)
    const m = new THREE.Matrix4(), col = new THREE.Color(), pal = [0xf472b6, 0xfbbf24, 0xffffff, 0xa78bfa, 0xf87171]
    for (let i = 0; i < n; i++) {
      const z = 10 - R() * 196, x = pathX(z) + (R() < 0.5 ? -1 : 1) * (2.4 + R() * 5)
      m.makeTranslation(x, 0.18, z); fl.setMatrixAt(i, m); fl.setColorAt(i, col.setHex(pal[Math.floor(R() * pal.length)]))
    }
    scene.add(fl)
  }

  // ── แสงเรือง (sprite) ──
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,190,80,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  })()

  // ── โคมไฟ = จุดคำถาม ──
  const lanterns = LANTERN_Z.map((z, i) => {
    const side = i % 2 ? 1 : -1, x = pathX(z) + side * 2.7
    const g = new THREE.Group(); g.position.set(x, 0, z)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.4, 8), mat(0x334155, { metalness: 0.4, roughness: 0.5 })); post.position.y = 1.2; post.castShadow = true; g.add(post)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.25, 10), mat(0x64748b)); base.position.y = 0.12; g.add(base)
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x000000, roughness: 0.3, transparent: true, opacity: 0.95 })
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lampMat); lamp.position.y = 2.75; g.add(lamp)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 4), mat(0x334155)); cap.position.y = 3.25; cap.rotation.y = Math.PI / 4; g.add(cap)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
    glow.position.y = 2.75; glow.scale.setScalar(4.5); g.add(glow)
    const num = label(String(i < 2 ? i + 1 : i < 11 ? i - 1 : i - 10), '#ffffffd9', '#2b4a68', 0.55); num.position.y = 3.9; g.add(num)
    scene.add(g)
    return { g, x, z, lamp, lampMat, glow, lit: false, idx: i }
  })

  // ── ประตูกั้นระหว่างโซน ──
  const gates = GATE_Z.map((z, k) => {
    const x = pathX(z), g = new THREE.Group(); g.position.set(x, 0, z)
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.4, 0.5), mat(0xcbd5e1)); p.position.set(s * 2.6, 1.7, 0); p.castShadow = true; g.add(p)
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf4b942, emissive: 0x6b4a00, emissiveIntensity: 0.6 })); top.position.set(s * 2.6, 3.6, 0); g.add(top)
    }
    const pivot = new THREE.Group(); pivot.position.set(-2.4, 1.3, 0); g.add(pivot)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.28), mat(0xef4444)); bar.position.x = 2.4; bar.castShadow = true; pivot.add(bar)
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), mat(0xffffff)); st.position.x = 0.8 + i * 1.6; pivot.add(st) }
    const sign = label(ZONES[k + 1].name, '#2b4a68e6', '#fff', 0.9); sign.position.set(0, 4.6, 0); g.add(sign)
    scene.add(g)
    return { g, pivot, z, open: false, a: 0 }
  })
  // ป้ายโซนแรก
  { const s = label(ZONES[0].name, '#2b4a68e6', '#fff', 0.9); s.position.set(pathX(4) - 4, 3, 4); scene.add(s) }

  // ── ประภาคารปลายทาง ──
  const light = (() => {
    const g = new THREE.Group(); const x = pathX(END_Z) + 1, z = END_Z - 3; g.position.set(x, 0, z)
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.5 - i * 0.16, 1.66 - i * 0.16, 1.6, 16), mat(i % 2 ? 0xef4444 : 0xf8fafc)); seg.position.y = 0.8 + i * 1.6; seg.castShadow = true; g.add(seg)
    }
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0x000000, transparent: true, opacity: 0.9 })
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.1, 12), lampMat); lamp.position.y = 8.6; g.add(lamp)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1, 12), mat(0x334155)); roof.position.y = 9.7; g.add(roof)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 8.6; glow.scale.setScalar(14); g.add(glow)
    scene.add(g)
    return { lampMat, glow }
  })()

  // ── ผู้เล่น ──
  const player = new THREE.Group()
  {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 4, 10), mat(0x6b9ac4, { roughness: 0.6 })); body.position.y = 0.85; body.castShadow = true; player.add(body)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat(0xf1c7a3)); head.position.y = 1.75; head.castShadow = true; player.add(head)
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x2b2118)); hair.position.y = 1.8; player.add(hair)
    for (const s of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111827 })); e.position.set(s, 1.78, 0.32); player.add(e) }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: 0xf4b942, transparent: true, opacity: 0.8, depthWrite: false }))
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; player.add(ring)
    player.userData.body = body
  }
  scene.add(player)

  // ลูกศรบนพื้น ชี้ไปยังโคมดวงถัดไป
  const arrow = (() => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.9); sh.lineTo(0.55, 0); sh.lineTo(0.2, 0); sh.lineTo(0.2, -0.6); sh.lineTo(-0.2, -0.6); sh.lineTo(-0.2, 0); sh.lineTo(-0.55, 0); sh.closePath()
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xf4b942, transparent: true, opacity: 0.9, depthWrite: false }))
    m.rotation.x = -Math.PI / 2
    const g = new THREE.Group(); g.add(m); g.position.y = 0.08; scene.add(g)
    return g
  })()
  // วงแหวนเรืองใต้โคมเป้าหมาย
  const beacon = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 32), new THREE.MeshBasicMaterial({ color: 0xf4b942, transparent: true, opacity: 0.7, depthWrite: false }))
  beacon.rotation.x = -Math.PI / 2; beacon.position.y = 0.06; scene.add(beacon)

  // ละอองหิ่งห้อย/หมอกลอย
  const motes = (() => {
    const n = IS_TOUCH ? 120 : 220, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { a[i * 3] = (R() - 0.5) * 50; a[i * 3 + 1] = 0.5 + R() * 6; a[i * 3 + 2] = (R() - 0.5) * 50 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3))
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: 0xfff1c2, size: 0.55, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }))
    scene.add(p); return p
  })()

  // ── สถานะ ──
  const S = { target: -1, paused: true, dawn: 0, near: false, zoneLit: [0, 0, 0] }
  const spawn = () => { player.position.set(pathX(6), 0, 6); player.rotation.y = Math.PI }
  spawn()

  // ── การควบคุม ──
  const keys = new Set()
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
  const typing = e => e.target.closest?.('textarea, input, select')
  addEventListener('keydown', e => {
    if (typing(e) || S.paused) return
    if (MOVE[e.code]) { keys.add(e.code); e.preventDefault() }
    if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); interact() }
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())
  // จอยสติ๊กลอย (มือถือ)
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }
  const joyEl = document.createElement('div'); joyEl.className = 'jr-joy'; joyEl.innerHTML = '<i></i>'; stage.appendChild(joyEl)
  const cv = renderer.domElement
  cv.addEventListener('pointerdown', e => {
    stage.focus({ preventScroll: true })
    if (e.pointerType === 'mouse' || joy.id !== null) return
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0
    const r = stage.getBoundingClientRect()
    joyEl.style.left = (e.clientX - r.left) + 'px'; joyEl.style.top = (e.clientY - r.top) + 'px'; joyEl.classList.add('on')
    cv.setPointerCapture(e.pointerId)
  })
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy
    const L = Math.hypot(dx, dy), M = 48
    if (L > M) { dx = dx / L * M; dy = dy / L * M }
    joy.x = dx / M; joy.y = dy / M
    joyEl.firstChild.style.transform = `translate(${dx}px, ${dy}px)`
  })
  const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joyEl.classList.remove('on'); joyEl.firstChild.style.transform = '' }
  cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd)
  // คลิกที่โคมเป้าหมายด้วยเมาส์ก็ตอบได้ (เมื่ออยู่ใกล้)
  cv.addEventListener('click', () => { if (S.near) interact() })

  function interact() { if (!S.paused && S.near && S.target >= 0) hooks.onInteract?.(S.target) }

  // ── ฟิสิกส์ง่ายๆ: อยู่ในแนวทางเดิน + ประตูปิดกั้น + ข้ามแม่น้ำได้แค่บนสะพาน ──
  function minZ() { return !gates[0].open ? GATE_Z[0] + 0.8 : !gates[1].open ? GATE_Z[1] + 0.8 : END_Z }
  function constrain(p) {
    p.z = Math.min(10, Math.max(minZ(), p.z))
    const cx = pathX(p.z)
    const half = p.z < RIVER[1] + 0.6 && p.z > RIVER[0] - 0.6 ? 1.05 : 8.5
    p.x = Math.min(cx + half, Math.max(cx - half, p.x))
    if (p.x > 8 && p.z < -118) p.x = Math.min(p.x, cx + 14) // ชายหาดกว้างขึ้นเล็กน้อย
    for (const l of lanterns) { const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); if (d < 0.75 && d > 1e-4) { p.x = l.x + dx / d * 0.75; p.z = l.z + dz / d * 0.75 } }
  }

  // ── ขนาดจอ ──
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(stage); resize()

  // ── วนเฟรม ──
  const clock = new THREE.Clock(), camT = new THREE.Vector3(), tmpC = new THREE.Color(), tmpF = new THREE.Color()
  let walkT = 0
  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime
    // เดิน
    let mx = joy.x, mz = joy.y
    for (const k of keys) { mx += MOVE[k][0]; mz += MOVE[k][1] }
    const L = Math.hypot(mx, mz)
    const moving = !S.paused && L > 0.08
    if (moving) {
      const sp = 7 * Math.min(1, L) / L
      player.position.x += mx * sp * dt; player.position.z += mz * sp * dt
      constrain(player.position)
      const want = Math.atan2(mx, mz)
      let d = want - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d))
      player.rotation.y += d * Math.min(1, dt * 12)
      walkT += dt * 10
    }
    player.userData.body.position.y = 0.85 + (moving ? Math.abs(Math.sin(walkT)) * 0.12 : Math.sin(t * 2) * 0.03)

    // โซนปัจจุบัน → หมอก/ท้องฟ้า (หมอกจางลงตามจำนวนโคมที่จุด)
    const zi = player.position.z > GATE_Z[0] ? 0 : player.position.z > GATE_Z[1] ? 1 : 2
    const Z = ZONES[zi], total = [2, 9, 8][zi]
    const clear = S.zoneLit[zi] / total
    let dens = Z.dens * (1 - clear * 0.6)
    tmpC.setHex(Z.sky); tmpF.setHex(Z.fog)
    if (S.dawn > 0) { tmpC.lerp(new THREE.Color(0xffd9a8), S.dawn); tmpF.lerp(new THREE.Color(0xffe6c4), S.dawn); dens *= 1 - S.dawn * 0.55 }
    scene.background.lerp(tmpC, dt * 1.5); scene.fog.color.lerp(tmpF, dt * 1.5)
    scene.fog.density += (dens - scene.fog.density) * dt * 1.5
    hemi.intensity = 0.85 + S.dawn * 0.3

    // โคมไฟ
    for (const l of lanterns) {
      const isT = l.idx === S.target
      const on = l.lit ? 1 : isT ? 0.35 + Math.sin(t * 5) * 0.25 : 0
      l.glow.material.opacity += (on - l.glow.material.opacity) * Math.min(1, dt * 8)
      l.lampMat.emissive.setHex(l.lit ? 0xffb733 : isT ? 0x8a6a20 : 0x000000)
      l.lampMat.emissiveIntensity = l.lit ? 1.6 : 1
      l.lamp.rotation.y += dt * (l.lit ? 0.6 : isT ? 1.6 : 0.2)
    }
    // ประตู
    for (const g of gates) { g.a += ((g.open ? -Math.PI / 2.2 : 0) - g.a) * Math.min(1, dt * 3); g.pivot.rotation.z = -g.a }
    // ประภาคาร
    light.glow.material.opacity += (S.dawn - light.glow.material.opacity) * dt * 2
    light.lampMat.emissive.setHex(S.dawn > 0.1 ? 0xffe08a : 0x000000)
    // น้ำไหล
    waterTex.offset.x = t * 0.02; waterTex.offset.y = t * 0.01
    motes.position.set(player.position.x, 0, player.position.z); motes.rotation.y = t * 0.03

    // เป้าหมาย / ลูกศร / ปุ่มตอบ
    const tg = lanterns[S.target]
    if (tg && !S.paused) {
      const dx = tg.x - player.position.x, dz = tg.z - player.position.z, d = Math.hypot(dx, dz)
      beacon.visible = true; beacon.position.x = tg.x; beacon.position.z = tg.z
      beacon.scale.setScalar(1 + Math.sin(t * 4) * 0.08)
      arrow.visible = d > 4
      arrow.position.set(player.position.x + dx / d * 1.6, 0.08, player.position.z + dz / d * 1.6)
      arrow.rotation.y = Math.atan2(dx, dz) + Math.PI
      const near = d < 2.8
      if (near !== S.near) { S.near = near; hooks.onNear?.(near) }
      hooks.onDistance?.(d)
    } else {
      beacon.visible = arrow.visible = false
      if (S.near) { S.near = false; hooks.onNear?.(false) }
    }

    // กล้องติดตาม
    const narrow = stage.clientWidth < stage.clientHeight
    camT.lerp(player.position, Math.min(1, dt * 5))
    camera.position.set(camT.x, narrow ? 21 : 16, camT.z + (narrow ? 12 : 12.5))
    camera.lookAt(camT.x, 0.8, camT.z - 1.5)
    sun.position.set(camT.x + 18, 34, camT.z + 14); sun.target.position.copy(camT); sun.target.updateMatrixWorld()

    renderer.render(scene, camera)
    requestAnimationFrame(tick)
  }
  camT.copy(player.position)
  requestAnimationFrame(tick)

  return {
    count: LANTERN_Z.length,
    setTarget(i) { S.target = i },
    setPaused(p) { S.paused = p; if (p) { keys.clear(); joy.x = joy.y = 0 } },
    light(i) { const l = lanterns[i]; if (l && !l.lit) { l.lit = true; S.zoneLit[ZONE_OF(i)]++ } },
    openGate(k) { if (gates[k]) gates[k].open = true },
    dawn(on) { S.dawn = on ? 1 : 0 },
    reset() {
      lanterns.forEach(l => { l.lit = false; l.glow.material.opacity = 0 })
      gates.forEach(g => { g.open = false })
      S.zoneLit = [0, 0, 0]; S.dawn = 0; S.target = -1
      spawn(); camT.copy(player.position)
    },
    focus() { stage.focus({ preventScroll: true }) },
  }
}

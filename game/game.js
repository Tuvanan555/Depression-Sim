// ══════════════════════════════════════════════════════════════════
//  เมืองหมอกเทา — เกม 3D มุมมองจากด้านบน (Three.js)
//  URL: game/play.html?ch=1&st=1  (ห้ามตั้งชื่อ index.html — Vercel cleanUrls จะตัดเป็น /game แล้วไฟล์ CSS/JS พาธเพี้ยน)
// ══════════════════════════════════════════════════════════════════
import * as THREE from 'three'
import { getStage, CHAPTERS, PROLOGUE, STAGE_COUNT } from './stages.js'
import { buildWorld, rng } from './world.js'
import { stageMinigames } from './minigame-data.js'
import { playMinigame } from './minigames.js'
import { stageReflections } from './reflect-data.js'
import { npcReflect, analyzeGameSession, isRiskText } from '../lib/ai.js'

const qs = new URLSearchParams(location.search)
const CH = Math.max(1, Math.min(4, parseInt(qs.get('ch') || '1', 10) || 1))
const ST = Math.max(1, Math.min(STAGE_COUNT[CH], parseInt(qs.get('st') || '1', 10) || 1))
const STAGE = getStage(CH, ST)
const THEME = CHAPTERS[CH].theme
const W = buildWorld(CH, ST)
const REFLECT = stageReflections(CH, ST)
const journal = [] // คำตอบที่ผู้เล่นพิมพ์ { npc, role, question, answer, reply }
let IS_TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
document.documentElement.classList.toggle('touch', IS_TOUCH)
// อุปกรณ์ไฮบริด: เปิดปุ่มสัมผัสเมื่อมีการแตะจอครั้งแรก
addEventListener('touchstart', () => { if (!IS_TOUCH) { IS_TOUCH = true; document.documentElement.classList.add('touch') } }, { once: true, passive: true })
const MINIS = stageMinigames(CH, ST)
// แบ่งรหัสผ่านด่านเป็น 3 ชิ้น (ชิ้นละ NPC) เช่น GEN001 → GE · N0 · 01
const CODE = STAGE.code
const FRAG = (() => { const n = Math.ceil(CODE.length / 3); return [0, 1, 2].map(i => ({ start: i * n, text: CODE.slice(i * n, i * n + n) })) })()
const MINI_NAME = { match: 'จับคู่คำ', sort: 'คัดแยก', order: 'เรียงลำดับ', memory: 'การ์ดความจำ' }
const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const hex = n => '#' + n.toString(16).padStart(6, '0')

// รอฟอนต์ไทยก่อนวาดป้ายชื่อ (สูงสุด 2.5 วิ)
try { await Promise.race([document.fonts.load('600 40px Prompt'), new Promise(r => setTimeout(r, 2500))]) } catch {}

// ─── Renderer / Scene ───────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: !IS_TOUCH, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = CH === 3 ? 0.95 : 1.08
$('stage').appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(THEME.sky)
scene.fog = new THREE.FogExp2(THEME.fog, THEME.density)

const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400)
let camDist = 1

scene.add(new THREE.HemisphereLight(CH === 3 ? 0xa8b8e0 : 0xf2f6ff, THEME.ground, 0.6 + THEME.light * 0.4))
scene.add(new THREE.AmbientLight(0xffffff, 0.12))
const sun = new THREE.DirectionalLight(CH === 4 ? 0xfff1d6 : 0xffffff, THEME.light * 1.9)
sun.position.set(-30, 60, 25)
sun.castShadow = true
sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 })
sun.shadow.normalBias = 0.02
sun.shadow.bias = -0.0008
scene.add(sun)

function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()

// ─── Helpers ────────────────────────────────────────────────────
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra })
function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true
  return o
}

function makeLabel(text, bg = '#0f172acc', fg = '#fff', scale = 1) {
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d')
  const font = '600 40px Prompt, "Noto Sans Thai", sans-serif'
  ctx.font = font
  const w = Math.ceil(ctx.measureText(text).width) + 40
  c.width = w; c.height = 64
  ctx.font = font
  ctx.fillStyle = bg
  ctx.beginPath(); ctx.roundRect(0, 4, w, 56, 28); ctx.fill()
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, 34)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }))
  sp.scale.set((w / 64) * 0.9 * scale, 0.9 * scale, 1)
  sp.renderOrder = 10
  return sp
}

// ─── Textures (canvas, procedural) ──────────────────────────────
const props3d = [] // วัตถุที่มีแอนิเมชัน (น้ำพุ ธง)
function canvasTex(w, h, draw, repeat = [1, 1], color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 4
  return t
}
function noise(ctx, w, h, base, amp, n = 2600, R = rng(7)) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < n; i++) {
    const v = (R() - 0.5) * amp
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`
    ctx.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2)
  }
}
const ASPHALT = canvasTex(256, 256, (c, w, h) => noise(c, w, h, hex(THEME.road), 0.22, 5000), [W.size / 10, W.size / 10])
const CONCRETE = canvasTex(128, 128, (c, w, h) => {
  noise(c, w, h, CH === 3 ? '#9aa1ad' : '#d3d6db', 0.12, 1200)
  c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2
  for (let i = 0; i <= w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke() }
}, [1, 1])
const GRASS = canvasTex(128, 128, (c, w, h) => {
  const g = CH === 3 ? '#3f6b4a' : CH === 4 ? '#7cc46e' : '#6f9a6d'
  noise(c, w, h, g, 0.25, 3000, rng(3))
}, [1, 1])
const TILES = canvasTex(128, 128, (c, w, h) => {
  noise(c, w, h, '#e7e1d6', 0.1, 800)
  c.strokeStyle = 'rgba(120,100,80,.25)'; c.lineWidth = 2
  for (let i = 0; i <= w; i += 21) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke() }
}, [1, 1])
const WOOD = canvasTex(128, 64, (c, w, h) => {
  noise(c, w, h, '#a47551', 0.15, 900)
  c.fillStyle = 'rgba(60,35,15,.35)'
  for (let y = 0; y < h; y += 12) c.fillRect(0, y, w, 1.5)
}, [1, 1])
function windowTexture(seed, lit) {
  const R = rng(seed)
  return canvasTex(64, 128, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 128)
    c.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < 128; y += 16) c.fillRect(0, y + 14, 64, 2) // แนวพื้นแต่ละชั้น
    for (let y = 3; y < 124; y += 16) for (let x = 5; x < 60; x += 15) {
      const on = R() < lit
      c.fillStyle = '#e2e8f0'; c.fillRect(x - 1, y - 1, 11, 12) // กรอบ
      c.fillStyle = on ? '#ffe9a8' : '#4b5a6e'; c.fillRect(x, y, 9, 10)
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x, y, 3, 10) // เงาสะท้อน
    }
  })
}
function emissiveTexture(seed, lit) {
  const R = rng(seed)
  return canvasTex(64, 128, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 64, 128)
    for (let y = 3; y < 124; y += 16) for (let x = 5; x < 60; x += 15) if (R() < lit) { c.fillStyle = '#ffd77a'; c.fillRect(x, y, 9, 10) }
  }, [1, 1], false)
}
const LIT = CH === 3 ? 0.55 : 0.22
const WIN_TEX = windowTexture(CH * 7 + 1, LIT)
const EMI_TEX = emissiveTexture(CH * 7 + 1, LIT)
const glowTex = canvasTex(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,220,150,.45)'); g.addColorStop(1, 'rgba(255,220,150,0)')
  c.fillStyle = g; c.fillRect(0, 0, 64, 64)
})

// ─── Build City ─────────────────────────────────────────────────
// พื้นนอกเมือง (หญ้า) + ถนนยางมะตอย
const outer = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: (() => { const t = GRASS.clone(); t.needsUpdate = true; t.repeat.set(60, 60); return t })(), roughness: 1 }))
outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; scene.add(outer)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(W.size, W.size), new THREE.MeshStandardMaterial({ map: ASPHALT, roughness: 0.95 }))
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true
scene.add(ground)

// ป้ายเส้นจราจร + ทางม้าลาย (InstancedMesh เพื่อความลื่น)
{
  const dashes = [], zebra = []
  const between = (t) => !W.roads.some(r => Math.abs(t - r) < W.ROAD / 2 + 1.6)
  for (const r of W.roads) for (let t = -W.half + 1; t < W.half - 1; t += 3) {
    if (!between(t)) continue
    dashes.push([t, r, 0], [r, t, Math.PI / 2])
  }
  for (const rx of W.roads) for (const rz of W.roads) {
    for (let k = -3; k <= 3; k++) {
      const o = W.ROAD / 2 + 1.1
      zebra.push([rx + k * 0.9, rz - o, Math.PI / 2], [rx + k * 0.9, rz + o, Math.PI / 2], [rx - o, rz + k * 0.9, 0], [rx + o, rz + k * 0.9, 0])
    }
  }
  const inst = (geo, matl, list, y) => {
    const im = new THREE.InstancedMesh(geo, matl, list.length)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
    list.forEach(([x, z, r], i) => { e.set(-Math.PI / 2, 0, r); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4) })
    im.receiveShadow = true; scene.add(im)
  }
  inst(new THREE.PlaneGeometry(1.5, 0.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8, transparent: true, opacity: 0.8 }), dashes, 0.02)
  inst(new THREE.PlaneGeometry(1.9, 0.45), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8, transparent: true, opacity: 0.85 }), zebra, 0.02)
}

// ── ระบบจางตึกที่บังกล้อง ──
const occluders = [] // { meshes:[], hide:[], body, op }
const occBodies = []
function registerOccluder(group, body) {
  const meshes = []
  group.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); meshes.push(o) } })
  const rec = { group, meshes, op: 1 }
  body.userData.occ = rec
  occluders.push(rec); occBodies.push(body)
  return rec
}

const curbMat = new THREE.MeshStandardMaterial({ color: CH === 3 ? 0x8b93a1 : 0xe5e7eb, roughness: 0.9 })
function tiledPlane(tex, w, d, x, z, y, extra = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, ...extra }))
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m)
  return m
}
const roofMat = mat(0x5b6675, { roughness: 0.9 })
const glassMat = new THREE.MeshStandardMaterial({ color: 0x23344a, roughness: 0.15, metalness: 0.3, emissive: 0x334155, emissiveIntensity: CH === 3 ? 0.9 : 0.25 })
const doorMat = mat(0x5b3a24)
const acMat = mat(0xcbd5e1, { roughness: 0.6 })
const tankMat = mat(0x94a3b8, { roughness: 0.5, metalness: 0.3 })
const labels3d = [] // ป้ายชื่อสถานที่ (จางตามระยะ)

function building(bd) {
  const g = new THREE.Group()
  const tex = WIN_TEX.clone(); tex.needsUpdate = true
  tex.repeat.set(Math.max(1, Math.round(bd.w / 3)), Math.max(1, Math.round(bd.h / 3.2)))
  const emi = EMI_TEX.clone(); emi.needsUpdate = true; emi.repeat.copy(tex.repeat)
  const wallMat = new THREE.MeshStandardMaterial({ color: bd.color, map: bd.style === 'house' ? null : tex, emissive: 0xffffff, emissiveMap: bd.style === 'house' ? null : emi, emissiveIntensity: bd.style === 'house' ? 0 : (CH === 3 ? 0.9 : 0.1), roughness: 0.82 })
  const body = box(bd.w, bd.h, bd.d, wallMat, 0, 0.3 + bd.h / 2, 0)
  g.add(body)
  const fz = (bd.face || 1) * (bd.d / 2 + 0.02)
  if (bd.style === 'house') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), mat(bd.roof, { roughness: 0.8 }))
    roof.rotation.y = Math.PI / 4; roof.scale.set((bd.w + 0.6), 1.8, (bd.d + 0.6)); roof.position.y = 0.3 + bd.h + 0.9
    roof.castShadow = true; g.add(roof)
    g.add(box(0.9, 1.6, 0.1, doorMat, 0, 1.1, fz))
    for (const s of [-1, 1]) g.add(box(1, 0.9, 0.08, glassMat, s * bd.w * 0.28, 1.9, fz))
  } else {
    // ขอบดาดฟ้า + อุปกรณ์บนหลังคา
    const top = 0.3 + bd.h
    g.add(box(bd.w + 0.25, 0.35, bd.d + 0.25, roofMat, 0, top + 0.17, 0))
    g.add(box(bd.w - 0.5, 0.1, bd.d - 0.5, mat(0x6b7280), 0, top + 0.36, 0))
    if (bd.style !== 'school') {
      g.add(box(1.1, 0.7, 0.9, acMat, bd.w * 0.22, top + 0.7, -bd.d * 0.18))
      if (bd.h > 8) { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 12), tankMat); tk.position.set(-bd.w * 0.22, top + 1, bd.d * 0.15); tk.castShadow = true; g.add(tk) }
    }
    // หน้าร้านชั้นล่าง + กันสาด
    if (bd.style === 'shop' || bd.style === 'cafe') {
      g.add(box(bd.w * 0.8, 1.6, 0.08, glassMat, 0, 1.2, fz))
      if (bd.awning) {
        const aw = box(bd.w * 0.9, 0.12, 1.1, mat(bd.awning, { roughness: 0.7 }), 0, 2.35, fz + Math.sign(fz) * 0.5)
        aw.rotation.x = Math.sign(fz) * 0.22; g.add(aw)
      }
    }
    if (bd.style === 'hospital') {
      const red = mat(0xdc2626)
      g.add(box(3.2, 0.25, 0.9, red, 0, top + 0.5, 0), box(0.9, 0.25, 3.2, red, 0, top + 0.5, 0))
      g.add(box(bd.w + 0.05, 0.6, bd.d + 0.05, mat(0x6b9ac4), 0, 2.6, 0))
      g.add(box(3, 2.2, 0.1, glassMat, 0, 1.4, bd.d / 2 + 0.02))
    }
    if (bd.style === 'school') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), mat(bd.roof || 0xb45309))
      roof.rotation.y = Math.PI / 4; roof.scale.set(bd.w + 0.8, 2.2, bd.d + 0.8); roof.position.y = top + 1.1; roof.castShadow = true; g.add(roof)
    }
    if (bd.style === 'library') {
      const colM = mat(0xf8fafc, { roughness: 0.6 })
      for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, bd.h - 0.6, 12), colM); c.position.set(k * bd.w * 0.18, 0.3 + (bd.h - 0.6) / 2, bd.d / 2 + 0.7); c.castShadow = true; g.add(c) }
      g.add(box(bd.w * 0.9, 0.5, 1.8, colM, 0, bd.h + 0.05, bd.d / 2 + 0.6))
      g.add(box(2, 2.4, 0.1, doorMat, 0, 1.5, bd.d / 2 + 0.02))
    }
  }
  g.position.set(bd.x, 0, bd.z)
  scene.add(g)
  registerOccluder(g, body)
  if (bd.sign) {
    const lb = makeLabel(bd.sign, '#335a7eee', '#fff', 1.15)
    lb.position.set(bd.x, 0.3 + bd.h + 3.2, bd.z); lb.material.depthTest = true; scene.add(lb)
  }
}

// ต้นไม้ (instanced): ลำต้น + ใบ 2 ชั้น
const treeList = W.trees
{
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 6), mat(0x7c5a3a), treeList.length)
  const leafA = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.1, 1), mat(CH === 3 ? 0x2f6b45 : CH === 4 ? 0x4caf50 : 0x5d8a5e, { flatShading: true }), treeList.length)
  const leafB = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 1), mat(CH === 3 ? 0x3d7f55 : CH === 4 ? 0x7bd36a : 0x77a873, { flatShading: true }), treeList.length)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  treeList.forEach((t, i) => {
    const s = t.s
    m4.compose(new THREE.Vector3(t.x, 0.8 * s + 0.3, t.z), q.identity(), new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m4)
    e.set(0, i, 0); q.setFromEuler(e)
    m4.compose(new THREE.Vector3(t.x, 2.2 * s + 0.3, t.z), q, new THREE.Vector3(s, s * 0.95, s)); leafA.setMatrixAt(i, m4)
    m4.compose(new THREE.Vector3(t.x + 0.25 * s, 3 * s + 0.3, t.z - 0.2 * s), q, new THREE.Vector3(s, s, s)); leafB.setMatrixAt(i, m4)
  })
  for (const im of [trunk, leafA, leafB]) { im.castShadow = true; im.receiveShadow = true; scene.add(im) }
}

// บล็อก: ทางเท้า (ขอบถนน) + พื้นที่ภายใน + สิ่งปลูกสร้าง
const benchMat = mat(0x8b5a2b), metalMat = mat(0x475569, { metalness: 0.4, roughness: 0.5 })
function bench(x, z, r) {
  const g = new THREE.Group()
  g.add(box(1.8, 0.12, 0.5, benchMat, 0, 0.55, 0), box(1.8, 0.45, 0.1, benchMat, 0, 0.85, -0.22))
  for (const s of [-0.75, 0.75]) g.add(box(0.1, 0.55, 0.45, metalMat, s, 0.28, 0))
  g.position.set(x, 0.3, z); g.rotation.y = r || 0; scene.add(g)
}
for (const b of W.blocks) {
  const inner = b.size - W.WALK * 2
  // ทางเท้ายกขอบ
  const side = box(b.size, 0.3, b.size, new THREE.MeshStandardMaterial({ map: (() => { const t = CONCRETE.clone(); t.needsUpdate = true; t.repeat.set(b.size / 2, b.size / 2); return t })(), roughness: 0.95 }), b.x, 0.15, b.z)
  side.castShadow = false; scene.add(side)
  scene.add(box(b.size + 0.2, 0.18, b.size + 0.2, curbMat, b.x, 0.09, b.z))
  // พื้นภายในบล็อก
  if (b.park) tiledPlane(GRASS, inner, inner, b.x, b.z, 0.31)
  else if (b.kind === 'school' || b.kind === 'playground') tiledPlane(GRASS, inner, inner, b.x, b.z, 0.31)
  for (const bd of b.buildings) building(bd)
  // ป้ายชื่อสถานที่ที่เดินเข้าได้
  if (b.label && !b.buildings.some(x => x.sign)) {
    const lb = makeLabel(b.label, b.goal ? '#b45309ee' : '#3d6a93e6', '#fff', 1.05)
    lb.position.set(b.x, 4.2, b.z - inner / 2 + 1); lb.material.depthTest = true; scene.add(lb)
    labels3d.push(lb)
  }
}

// อุปกรณ์ประกอบฉาก
const waterMats = []
for (const p of W.props) {
  if (p.t === 'path') tiledPlane(CONCRETE, p.w, p.d, p.x, p.z, 0.33)
  else if (p.t === 'tiles') tiledPlane(TILES, p.w, p.d, p.x, p.z, 0.32)
  else if (p.t === 'sand') tiledPlane(canvasTex(64, 64, (c, w, h) => noise(c, w, h, '#e9d8a6', 0.15, 600)), p.w, p.d, p.x, p.z, 0.33)
  else if (p.t === 'field') {
    tiledPlane(GRASS, p.w, p.d, p.x, p.z, 0.33, { color: 0xbfe3a5 })
    const lineM = new THREE.MeshBasicMaterial({ color: 0xffffff })
    for (const [w, d, dx, dz] of [[p.w - 1, 0.12, 0, -p.d / 2 + 0.5], [p.w - 1, 0.12, 0, p.d / 2 - 0.5], [0.12, p.d - 1, -p.w / 2 + 0.5, 0], [0.12, p.d - 1, p.w / 2 - 0.5, 0], [0.12, p.d - 1, 0, 0]]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineM); l.rotation.x = -Math.PI / 2; l.position.set(p.x + dx, 0.35, p.z + dz); scene.add(l)
    }
    for (const s of [-1, 1]) { const gl = new THREE.Group(); gl.add(box(0.1, 1.4, 0.1, acMat, 0, 0.7, -1), box(0.1, 1.4, 0.1, acMat, 0, 0.7, 1), box(0.1, 0.1, 2.1, acMat, 0, 1.4, 0)); gl.position.set(p.x + s * (p.w / 2 - 0.6), 0.3, p.z); scene.add(gl) }
  }
  else if (p.t === 'fountain') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r + 0.2, 0.7, 32), mat(0xd6d3d1)); rim.position.set(p.x, 0.65, p.z); rim.castShadow = true; scene.add(rim)
    const wm = new THREE.MeshStandardMaterial({ color: 0x6fb3d6, roughness: 0.1, metalness: 0.2, emissive: 0x1e5a7a, emissiveIntensity: 0.3 })
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r - 0.25, 32), wm); w.rotation.x = -Math.PI / 2; w.position.set(p.x, 0.95, p.z); scene.add(w); waterMats.push(wm)
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.2, 12), mat(0xe7e5e4)); col.position.set(p.x, 1.6, p.z); col.castShadow = true; scene.add(col)
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.4, 0.35, 20), mat(0xe7e5e4)); bowl.position.set(p.x, 2.6, p.z); scene.add(bowl)
    const spray = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.45, depthWrite: false }))
    spray.position.set(p.x, 3.3, p.z); spray.rotation.x = Math.PI; scene.add(spray); spray.userData.spin = true
    props3d.push(spray)
  }
  else if (p.t === 'pond') {
    const wm = new THREE.MeshStandardMaterial({ color: CH === 3 ? 0x2b5d7a : 0x5fa8cc, roughness: 0.08, metalness: 0.25, emissive: 0x0e3a52, emissiveIntensity: 0.25 })
    const shore = new THREE.Mesh(new THREE.CircleGeometry(p.r + 0.6, 40), mat(0xc9b38a)); shore.rotation.x = -Math.PI / 2; shore.position.set(p.x, 0.32, p.z); scene.add(shore)
    const w = new THREE.Mesh(new THREE.CircleGeometry(p.r, 40), wm); w.rotation.x = -Math.PI / 2; w.position.set(p.x, 0.34, p.z); w.receiveShadow = true; scene.add(w); waterMats.push(wm)
    const padM = mat(0x4d9b4f)
    for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 1 + (k % 3); const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), padM); pad.rotation.x = -Math.PI / 2; pad.position.set(p.x + Math.cos(a) * r, 0.36, p.z + Math.sin(a) * r); scene.add(pad) }
    const lotus = mat(0xf9a8d4, { emissive: 0xf472b6, emissiveIntensity: 0.15 })
    for (let k = 0; k < 4; k++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lotus); fl.position.set(p.x + Math.cos(k * 1.7) * 2, 0.45, p.z + Math.sin(k * 1.7) * 2); scene.add(fl) }
  }
  else if (p.t === 'bench') bench(p.x, p.z, p.r)
  else if (p.t === 'flower') {
    scene.add(box(p.w, 0.35, p.d, mat(0x8b6b4a), p.x, 0.45, p.z))
    const fm = mat(p.c, { emissive: p.c, emissiveIntensity: 0.12 })
    for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), fm); f.position.set(p.x + ((k % 3) - 1) * p.w * 0.28, 0.75, p.z + (Math.floor(k / 3) - 1) * p.d * 0.28); scene.add(f) }
  }
  else if (p.t === 'stall') {
    const g = new THREE.Group()
    g.add(box(2.4, 0.9, 1.4, mat(0x9a7b5a), 0, 0.75, 0))
    const stripe = canvasTex(64, 16, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : hex(p.c); c.fillRect(i * 8, 0, 8, 16) } })
    g.add(box(2.8, 0.12, 1.9, new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.7 }), 0, 2.3, 0))
    for (const [sx, sz] of [[-1.25, -0.8], [1.25, -0.8], [-1.25, 0.8], [1.25, 0.8]]) g.add(box(0.08, 2, 0.08, metalMat, sx, 1.3, sz))
    const goods = [0xf97316, 0xfacc15, 0x84cc16, 0xef4444]
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat(goods[k])); s.position.set(-0.8 + k * 0.55, 1.35, 0.2); g.add(s) }
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'table') {
    const g = new THREE.Group()
    g.add(box(1, 0.08, 1, mat(0xf5f5f4), 0, 0.85, 0), box(0.08, 0.8, 0.08, metalMat, 0, 0.45, 0))
    const um = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 8), mat(p.c)); um.position.y = 2.2; um.castShadow = true; g.add(um)
    g.add(box(0.05, 1.4, 0.05, metalMat, 0, 1.5, 0))
    for (const s of [-1, 1]) g.add(box(0.45, 0.45, 0.45, mat(0x7c5a3a), s * 0.85, 0.45, 0))
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'slide') {
    const g = new THREE.Group()
    g.add(box(1.2, 2, 1.2, mat(0xf59e0b), 0, 1, -1.2))
    const s = box(0.9, 0.1, 3, mat(0x6b9ac4), 0, 1.1, 0.6); s.rotation.x = 0.5; g.add(s)
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'swing') {
    const g = new THREE.Group(), red = mat(0xef4444)
    for (const s of [-1.6, 1.6]) g.add(box(0.12, 2.6, 0.12, red, s, 1.3, 0))
    g.add(box(3.4, 0.12, 0.12, red, 0, 2.6, 0))
    for (const s of [-0.7, 0.7]) { g.add(box(0.03, 1.8, 0.03, metalMat, s - 0.25, 1.7, 0), box(0.03, 1.8, 0.03, metalMat, s + 0.25, 1.7, 0), box(0.6, 0.06, 0.3, mat(0x1e293b), s, 0.8, 0)) }
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'seesaw') {
    const g = new THREE.Group()
    g.add(box(0.4, 0.5, 0.4, metalMat, 0, 0.25, 0))
    const plank = box(3, 0.1, 0.4, mat(0x10b981), 0, 0.55, 0); plank.rotation.z = 0.18; g.add(plank)
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'ambulance') {
    const g = new THREE.Group()
    g.add(box(2.6, 1.3, 1.3, mat(0xf8fafc, { roughness: 0.4 }), 0, 0.95, 0), box(0.8, 0.2, 1.32, mat(0xdc2626), -0.4, 1.2, 0), box(0.3, 0.2, 0.5, mat(0x3b82f6, { emissive: 0x3b82f6, emissiveIntensity: 0.8 }), 0.4, 1.7, 0))
    g.position.set(p.x, 0.3, p.z); scene.add(g)
  }
  else if (p.t === 'flag') {
    scene.add(box(0.1, 5, 0.1, metalMat, p.x, 2.8, p.z))
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(30, 20, (c) => { const cs = ['#a51931', '#f4f5f8', '#2d2a4a', '#f4f5f8', '#a51931']; const hs = [3, 3, 8, 3, 3]; let y = 0; cs.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, y, 30, hs[i]); y += hs[i] }) }), side: THREE.DoubleSide }))
    fl.position.set(p.x + 0.75, 4.8, p.z); scene.add(fl); fl.userData.flag = true; props3d.push(fl)
  }
  else if (p.t === 'statue') {
    scene.add(box(1.2, 1, 1.2, mat(0xd6d3d1), p.x, 0.8, p.z))
    const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1, 4, 10), mat(0x9ca3af, { metalness: 0.5, roughness: 0.4 })); s.position.set(p.x, 2.2, p.z); s.castShadow = true; scene.add(s)
  }
}

// ริมน้ำ: ทางเดินไม้ + ราวกั้น + แม่น้ำ
{
  const pr = W.promenade
  const w = pr.maxX - pr.minX, d = pr.maxZ - pr.minZ
  const deck = tiledPlane(WOOD, w, d, (pr.minX + pr.maxX) / 2, (pr.minZ + pr.maxZ) / 2, 0.06)
  deck.material.map.repeat.set(w / 3, d / 3)
  scene.add(box(w, 0.25, 0.25, mat(0xe2e8f0), 0, 1, pr.minZ))
  for (let x = pr.minX + 1; x < pr.maxX; x += 4) scene.add(box(0.15, 1, 0.15, mat(0x94a3b8), x, 0.5, pr.minZ))
  const wm = new THREE.MeshStandardMaterial({ color: CH === 3 ? 0x1f3f5b : CH === 4 ? 0x7cc0e0 : 0x5b8fae, roughness: 0.08, metalness: 0.3, emissive: 0x0b2a3d, emissiveIntensity: 0.2, transparent: true, opacity: 0.95,
    map: canvasTex(128, 128, (c, ww, hh) => { noise(c, ww, hh, '#ffffff', 0.18, 900, rng(11)); c.strokeStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 30; i++) { const y = (i * 37) % hh, x = (i * 53) % ww; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y); c.stroke() } }, [30, 6]) })
  const river = new THREE.Mesh(new THREE.PlaneGeometry(700, 60), wm); river.rotation.x = -Math.PI / 2; river.position.set(0, -0.05, pr.minZ - 30); river.receiveShadow = true; scene.add(river)
  waterMats.push(wm)
  const lb = makeLabel('ทางเดินริมน้ำ', '#3d6a93e6', '#fff', 1.05); lb.position.set(0, 3.2, (pr.minZ + pr.maxZ) / 2); lb.material.depthTest = true; scene.add(lb); labels3d.push(lb)
}

// เสาไฟมุมบล็อก (instanced) + แสงเรือง (Points)
{
  const pos = []
  for (const b of W.blocks) for (const sx of [-1, 1]) for (const sz of [-1, 1]) pos.push([b.x + sx * (b.size / 2 - 0.5), b.z + sz * (b.size / 2 - 0.5)])
  for (let x = W.promenade.minX + 6; x < W.promenade.maxX; x += 14) pos.push([x, W.promenade.minZ + 0.6])
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 3.8, 6), mat(0x334155, { metalness: 0.4 }), pos.length)
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffe9a8, emissiveIntensity: CH === 3 ? 2.4 : 0.9 }), pos.length)
  const m4 = new THREE.Matrix4()
  const glow = []
  pos.forEach(([x, z], i) => { m4.makeTranslation(x, 2.2, z); pole.setMatrixAt(i, m4); m4.makeTranslation(x, 4.15, z); head.setMatrixAt(i, m4); glow.push(x, 4.15, z) })
  pole.castShadow = true; scene.add(pole); scene.add(head)
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3))
  scene.add(new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex, size: CH === 3 ? 4.2 : 2.4, transparent: true, opacity: CH === 3 ? 0.9 : 0.45, depthWrite: false, blending: THREE.AdditiveBlending })))
}

// ละอองลอย (บรรยากาศ): ฝุ่นหมอก / หิ่งห้อย / กลีบดอกไม้ ตามบท
const motes = (() => {
  const n = IS_TOUCH ? 140 : 260, arr = new Float32Array(n * 3), R = rng(CH * 5 + ST)
  for (let i = 0; i < n; i++) { arr[i * 3] = (R() - 0.5) * 70; arr[i * 3 + 1] = 0.6 + R() * 7; arr[i * 3 + 2] = (R() - 0.5) * 70 }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  const col = { 1: 0xdfe5ee, 2: 0xe6eefb, 3: 0xffe27a, 4: 0xffc6d9 }[CH]
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: col, size: CH === 3 ? 0.9 : 0.6, transparent: true, opacity: CH === 3 ? 0.9 : 0.55, depthWrite: false, blending: CH === 3 ? THREE.AdditiveBlending : THREE.NormalBlending }))
  scene.add(p)
  return p
})()

// รถวิ่ง (มีล้อ + ไฟหน้า)
const cars = []
{
  const R = rng(CH * 91 + ST)
  const colors = [0xef4444, 0x6b9ac4, 0xf59e0b, 0x10b981, 0xf8fafc, 0x5b9bb5, 0x334155]
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 12), wheelMat = mat(0x111827)
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfffbe6, emissive: 0xfff1b8, emissiveIntensity: CH === 3 ? 2 : 0.6 })
  for (let k = 0; k < 14; k++) {
    const g = new THREE.Group()
    const col = colors[k % colors.length]
    g.add(box(2.4, 0.65, 1.15, mat(col, { roughness: 0.35, metalness: 0.2 }), 0, 0.6, 0))
    g.add(box(1.3, 0.5, 1.05, glassMat, -0.1, 1.15, 0))
    for (const [x, z] of [[-0.8, -0.58], [0.8, -0.58], [-0.8, 0.58], [0.8, 0.58]]) { const w = new THREE.Mesh(wheelGeo, wheelMat); w.rotation.x = Math.PI / 2; w.position.set(x, 0.32, z); g.add(w) }
    for (const z of [-0.35, 0.35]) g.add(box(0.06, 0.18, 0.25, lightMat, 1.21, 0.65, z))
    const axis = R() < 0.5 ? 'x' : 'z'
    const lane = W.roads[Math.floor(R() * W.roads.length)] + (R() < 0.5 ? -1.8 : 1.8)
    const speed = (5 + R() * 5) * (R() < 0.5 ? 1 : -1)
    g.userData = { axis, lane, t: (R() - 0.5) * W.size, speed }
    scene.add(g); cars.push(g)
  }
}

// ─── Characters ─────────────────────────────────────────────────
function person(color, skin = 0xf1c7a3) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.8, 4, 10), mat(color, { roughness: 0.6 }))
  body.position.y = 0.9; body.castShadow = true; g.add(body)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mat(skin, { roughness: 0.7 }))
  head.position.y = 1.85; head.castShadow = true; g.add(head)
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x2b2118))
  hair.position.y = 1.9; g.add(hair)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 })
  for (const s of [-0.13, 0.13]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat); e.position.set(s, 1.88, 0.34); g.add(e)
  }
  g.userData.body = body
  return g
}

const player = person(0x6b9ac4)
player.position.set(W.spawn.x, 0, W.spawn.z)
const pLabel = makeLabel('ฟ้า (คุณ)', '#4a7ba6e6'); pLabel.position.y = 2.9; player.add(pLabel)
scene.add(player)
// วงแหวนใต้ผู้เล่น + เงาโครงร่าง: มองเห็นได้เสมอแม้ตึกบัง
const pRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 32), new THREE.MeshBasicMaterial({ color: 0xf4b942, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }))
pRing.rotation.x = -Math.PI / 2; pRing.position.y = 0.36; pRing.renderOrder = 20; player.add(pRing)
const ghostMat = new THREE.MeshBasicMaterial({ color: 0xf4b942, transparent: true, opacity: 0, depthTest: false, depthWrite: false })
const ghost = new THREE.Group()
player.traverse(o => { if (o.isMesh && o !== pRing && o.geometry.type !== 'RingGeometry') { const m = new THREE.Mesh(o.geometry, ghostMat); m.position.copy(o.position); m.scale.copy(o.scale); m.userData.src = o; ghost.add(m) } })
ghost.renderOrder = 19; ghost.traverse(o => { o.renderOrder = 19 }); player.add(ghost)

const npcs = STAGE.npcs.map((d, i) => {
  const g = person(d[2])
  const pos = W.npcs[i]
  g.position.set(pos.x, 0, pos.z)
  g.rotation.y = Math.atan2(W.spawn.x - pos.x, W.spawn.z - pos.z)
  const label = makeLabel(d[0], hex(d[2]) + 'ee'); label.position.y = 2.9; g.add(label)
  const mark = makeLabel('!', '#f59e0b', '#fff', 1.1); mark.position.y = 3.8; g.add(mark)
  scene.add(g)
  return { g, mark, data: d, done: false, idx: i, x: pos.x, z: pos.z }
})

// ชิ้นส่วนแสง
const shardGeo = new THREE.OctahedronGeometry(0.55)
const shards = W.shards.map((p, i) => {
  const m = new THREE.Mesh(shardGeo, new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffd84d, emissiveIntensity: 1.4, roughness: 0.2 }))
  m.position.set(p.x, 1.2, p.z); m.castShadow = true
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.55, side: THREE.DoubleSide }))
  halo.rotation.x = -Math.PI / 2; halo.position.set(p.x, 0.05, p.z)
  scene.add(m); scene.add(halo)
  return { m, halo, x: p.x, z: p.z, got: false, fact: STAGE.facts[i] }
})

// ประตูแสง
const gate = new THREE.Group()
{
  const stone = mat(0xe7e5e4)
  gate.add(box(0.8, 4.2, 0.8, stone, -2, 2.1, 0))
  gate.add(box(0.8, 4.2, 0.8, stone, 2, 2.1, 0))
  gate.add(box(5.4, 0.7, 1.0, stone, 0, 4.4, 0))
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.12, depthWrite: false })
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 40, 24, 1, true), beamMat)
  beam.position.y = 20; gate.add(beam)
  gate.userData.beam = beam
  const label = makeLabel('ประตูแสง', '#b45309dd'); label.position.y = 5.6; gate.add(label)
  gate.position.set(W.goal.x, 0.3, W.goal.z)
  scene.add(gate)
}

// ─── Input ──────────────────────────────────────────────────────
const keys = new Set()
const joy = { x: 0, y: 0 }
// ใช้ e.code (ตำแหน่งปุ่มจริง) → ใช้ได้แม้เปิดแป้นพิมพ์ภาษาไทยอยู่ (W = ไ, E = ำ)
const MOVE_CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD']
addEventListener('keydown', e => {
  // กำลังพิมพ์คำตอบ → ไม่ให้ปุ่มเดิน/E ทำงาน (Ctrl+Enter = ส่ง)
  if (e.target.closest?.('textarea, input')) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitReflect() }
    return
  }
  if (MOVE_CODES.includes(e.code)) { keys.add(e.code); e.preventDefault() }
  if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); onAction() }
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
  if (m && state === 'dialog') pickOption(parseInt(m[1], 10) - 1)
})
addEventListener('keyup', e => keys.delete(e.code))
// คลิกในเกมแล้วให้หน้าต่างเกมรับปุ่มคีย์บอร์ดทันที
addEventListener('pointerdown', () => window.focus())
addEventListener('blur', () => keys.clear())
addEventListener('wheel', e => { camDist = Math.max(0.6, Math.min(1.6, camDist + Math.sign(e.deltaY) * 0.08)) }, { passive: true })

// ── จอยสติ๊กลอย: แตะตรงไหนก็ได้ครึ่งจอซ้าย จอยจะไปเกิดตรงนั้น ──
{
  const zone = $('touch-zone'), pad = $('joy'), knob = $('joy-knob')
  let id = null, cx = 0, cy = 0
  const M = 46
  const begin = (e, src) => {
    if (id !== null || !['play', 'free'].includes(state)) return
    id = e.pointerId; src.setPointerCapture(id)
    if (src === zone) {
      const r = pad.getBoundingClientRect()
      const x = Math.max(r.width / 2 + 8, Math.min(innerWidth / 2, e.clientX))
      const y = Math.max(r.height / 2 + 8, Math.min(innerHeight - r.height / 2 - 8, e.clientY))
      pad.style.left = `${x - r.width / 2}px`; pad.style.top = `${y - r.height / 2}px`; pad.style.bottom = 'auto'
      cx = x; cy = y
    } else {
      const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2
    }
    pad.classList.add('on')
    move(e)
  }
  const move = e => {
    if (e.pointerId !== id) return
    let dx = e.clientX - cx, dy = e.clientY - cy
    const L = Math.hypot(dx, dy)
    if (L > M) { dx = dx / L * M; dy = dy / L * M }
    knob.style.transform = `translate(${dx}px, ${dy}px)`
    joy.x = dx / M; joy.y = dy / M
  }
  const end = e => {
    if (e.pointerId !== id) return
    id = null; joy.x = joy.y = 0; knob.style.transform = ''
    pad.classList.remove('on'); pad.style.left = pad.style.top = pad.style.bottom = ''
  }
  for (const el of [zone, pad]) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); begin(e, el) })
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  $('btn-act').addEventListener('pointerdown', e => { e.preventDefault(); onAction() })
  const zoom = d => { camDist = Math.max(0.6, Math.min(1.6, camDist + d)) }
  $('btn-zin').addEventListener('click', () => zoom(-0.15))
  $('btn-zout').addEventListener('click', () => zoom(0.15))
  const fsOk = document.fullscreenEnabled || document.webkitFullscreenEnabled
  if (!fsOk) $('btn-fs').remove()
  else $('btn-fs').addEventListener('click', () => {
    const d = document, el = d.documentElement
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d)
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el)?.catch?.(() => {})
  })
  // กันการซูมหน้าเว็บด้วยการแตะสองครั้ง / หนีบนิ้ว
  addEventListener('dblclick', e => e.preventDefault())
  addEventListener('gesturestart', e => e.preventDefault())
  // ย่อ/ขยายกล่องภารกิจ (ประหยัดพื้นที่บนจอโทรศัพท์)
  const qt = $('q-toggle')
  if (innerWidth < 640) { $('quest').classList.add('collapsed'); qt.setAttribute('aria-expanded', 'false') }
  qt.addEventListener('click', () => { const c = $('quest').classList.toggle('collapsed'); qt.setAttribute('aria-expanded', String(!c)) })
}
const buzz = ms => { try { navigator.vibrate?.(ms) } catch {} }
let actCtx = ''
function setActLabel(ctx) {
  if (ctx === actCtx) return
  actCtx = ctx
  const L = { talk: 'คุย', next: 'ต่อไป', gate: 'เปิดประตู', '': 'E' }
  $('act-lbl').textContent = L[ctx] ?? 'E'
  $('btn-act').classList.toggle('ready', ctx !== '')
}

// ─── Game State ─────────────────────────────────────────────────
let state = 'intro' // intro | play | dialog | done
let nearNpc = null
let dlg = null
const doneCount = () => npcs.filter(n => n.done).length + shards.filter(s => s.got).length
const revealed = () => { const r = Array(CODE.length).fill(''); npcs.forEach(n => { if (n.done) { const f = FRAG[n.idx]; for (let i = 0; i < f.text.length; i++) r[f.start + i] = f.text[i] } }); return r }
const allDone = () => npcs.every(n => n.done) && shards.every(s => s.got)

function renderQuest() {
  $('q-title').textContent = `${STAGE.district}`
  const li = []
  npcs.forEach(n => li.push(`<li class="${n.done ? 'done' : ''}">${esc(n.data[0])} · ${MINI_NAME[MINIS[n.idx].type]}</li>`))
  const got = shards.filter(s => s.got).length
  li.push(`<li class="${got === shards.length ? 'done' : ''}">เก็บชิ้นส่วนแสง ${got}/${shards.length}</li>`)
  if (allDone()) li.push('<li class="goal">ไปที่ประตูแสง!</li>')
  $('q-list').innerHTML = li.join('')
  const rev = revealed()
  $('q-code').innerHTML = rev.map(c => `<span class="${c ? 'on' : ''}">${c ? esc(c) : '•'}</span>`).join('')
  const p = doneCount() / (npcs.length + shards.length)
  $('fog-bar').style.width = `${Math.round((1 - p) * 100)}%`
  scene.fog.density = THEME.density * (1 - 0.65 * p)
}

let toastTimer = 0
function toast(html, ms = 4200) {
  const t = $('toast'); t.innerHTML = html; t.classList.remove('hidden')
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms)
}

function showOverlay(html) { $('ov-card').innerHTML = html; $('overlay').classList.remove('hidden') }
function hideOverlay() { $('overlay').classList.add('hidden') }

function intro() {
  const first = CH === 1 && ST === 1
  showOverlay(`
    <span class="chip">${esc(CHAPTERS[CH].name)} · ด่านที่ ${ST}</span>
    <h1>${esc(STAGE.title)}</h1>
    <h2>${esc(STAGE.district)}</h2>
    ${first ? `<p>${esc(PROLOGUE)}</p>` : ''}
    <p>${esc(STAGE.intro)}</p>
    <div class="goals">
      <b>ภารกิจ</b><br>
      ${STAGE.npcs.map((n, i) => `คุยกับ <b>${esc(n[0])}</b> → ตอบคำถาม → มินิเกม <b>${MINI_NAME[MINIS[i].type]}</b> → ได้รหัสชิ้นที่ ${i + 1}`).join('<br>')}<br>
      เก็บชิ้นส่วนแสง 3 ชิ้นบนถนน<br>
      รหัสครบ 3 ชิ้นแล้วไปที่ <b>ประตูแสง</b> เพื่อรับกุญแจผ่านด่าน
    </div>
    <div class="keys-touch">ลากนิ้วบนครึ่งจอซ้ายเพื่อเดิน · แตะปุ่มกลมด้านขวาเพื่อคุย / ไปต่อ · ปุ่มแว่นขยายใช้ซูม</div>
    <div class="keys">บังคับ: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · <kbd>E</kbd> คุย / โต้ตอบ / ไปต่อ · <kbd>1</kbd>–<kbd>4</kbd> เลือกคำตอบ · ล้อเมาส์ ซูม</div>
    <div class="row"><button class="btn" id="btn-start">เริ่มเดินทาง (E) ▸</button></div>`)
  $('btn-start').onclick = start
}

function start() {
  hideOverlay()
  $('hud').classList.remove('hidden')
  state = 'play'
  renderQuest()
  renderer.domElement.focus?.()
}

// ─── Dialog ─────────────────────────────────────────────────────
function openDialog(n) {
  state = 'dialog'
  buzz(10)
  $('prompt').classList.add('hidden')
  const [name, role, color, lines] = n.data
  const order = n.data[5].map((_, i) => i).sort(() => Math.random() - 0.5)
  dlg = { n, step: 0, lines, phase: n.done ? 'after' : 'lines', wrong: new Set(), order }
  $('dlg-name').textContent = name
  $('dlg-role').textContent = role
  $('dlg-dot').style.background = hex(color)
  $('dialog').classList.remove('hidden')
  // หันหน้าหาผู้เล่น
  n.g.rotation.y = Math.atan2(player.position.x - n.x, player.position.z - n.z)
  renderDialog()
}

function renderDialog() {
  const { n, phase } = dlg
  const [, , , lines, q, opts, ans, explain] = n.data
  const opt = $('dlg-opts'), text = $('dlg-text'), next = $('dlg-next')
  opt.innerHTML = ''
  next.classList.remove('hidden')
  if (phase === 'lines') {
    text.textContent = lines[dlg.step]
    next.textContent = dlg.step < lines.length - 1 ? 'ต่อไป (E) ▸' : 'ฟังคำถาม (E) ▸'
  } else if (phase === 'question') {
    text.innerHTML = `<span class="q">${esc(q)}</span>`
    dlg.order.forEach((oi, i) => {
      const b = document.createElement('button')
      b.className = 'opt'; b.innerHTML = `<span class="k">${i + 1}</span>${esc(opts[oi])}`
      b.disabled = dlg.wrong.has(i)
      b.onclick = () => pickOption(i)
      opt.appendChild(b)
    })
    if (dlg.wrong.size) text.innerHTML += `<br><span class="bad">ยังไม่ถูกนะ ลองคิดอีกครั้ง</span>`
    next.classList.add('hidden')
  } else if (phase === 'correct') {
    text.innerHTML = `<span class="ok">ถูกต้อง!</span> ${esc(explain)}`
    next.textContent = 'คุยต่ออีกนิด (E) ▸'
  } else if (phase === 'reflect') {
    text.innerHTML = `<span class="q">${esc(REFLECT[n.idx])}</span><br><small class="hint">ไม่มีคำตอบถูกหรือผิด พิมพ์ตามที่รู้สึกได้เลย · คำตอบจะถูกส่งให้ AI ช่วยสะท้อนความคิด (ไม่ใช่การวินิจฉัย)</small>`
    opt.innerHTML = `<textarea id="dlg-input" class="dlg-input" rows="3" maxlength="600" placeholder="พิมพ์ความในใจของเธอที่นี่..."></textarea>
      <div class="dlg-row"><button class="btn ghost" id="dlg-skip">ข้าม</button><button class="btn" id="dlg-send">ส่งคำตอบ <small>(Ctrl+Enter)</small></button></div>`
    $('dlg-send').onclick = submitReflect
    $('dlg-skip').onclick = () => { journal.push({ npc: n.data[0], role: n.data[1], question: REFLECT[n.idx], answer: '' }); startMinigame(n) }
    setTimeout(() => $('dlg-input')?.focus(), 30)
    next.classList.add('hidden')
  } else if (phase === 'thinking') {
    text.innerHTML = `<span class="thinking"><i></i><i></i><i></i></span> ${esc(n.data[0])} กำลังฟังเธออยู่...`
    next.classList.add('hidden')
  } else if (phase === 'replied') {
    const j = journal[journal.length - 1]
    text.innerHTML = `<div class="you">เธอ: ${esc(j.answer)}</div>${esc(j.reply)}` +
      (j.risk ? `<div class="sos">ถ้าตอนนี้ใจหนักมาก เธอไม่ต้องแบกไว้คนเดียวนะ โทร <b>1323</b> สายด่วนสุขภาพจิต ฟรี 24 ชม. หรือบอกคนที่เธอไว้ใจ</div>` : '')
    next.textContent = 'เล่นมินิเกม (E) ▸'
  } else if (phase === 'after') {
    text.innerHTML = `ขอบคุณนะ จำไว้ว่า: <i>${esc(explain)}</i><br>รหัสชิ้นที่ ${n.idx + 1} ของเธอคือ <b>${esc(FRAG[n.idx].text)}</b>`
    next.textContent = 'ปิด (E)'
  }
}

function pickOption(i) {
  if (!dlg || dlg.phase !== 'question' || dlg.wrong.has(i)) return
  if (i >= dlg.order.length) return
  if (dlg.order[i] === dlg.n.data[6]) { dlg.phase = 'correct'; renderDialog() }
  else { dlg.wrong.add(i); renderDialog() }
}

function advanceDialog() {
  if (!dlg) return
  if (dlg.phase === 'lines') {
    if (dlg.step < dlg.lines.length - 1) dlg.step++
    else dlg.phase = 'question'
    renderDialog()
  } else if (dlg.phase === 'correct') {
    dlg.phase = 'reflect'; renderDialog()
  } else if (dlg.phase === 'replied') {
    startMinigame(dlg.n)
  } else if (dlg.phase === 'after') closeDialog()
}

async function submitReflect() {
  if (!dlg || dlg.phase !== 'reflect') return
  const answer = ($('dlg-input')?.value || '').trim()
  if (!answer) { $('dlg-input')?.focus(); return }
  const n = dlg.n, cur = dlg
  const j = { npc: n.data[0], role: n.data[1], question: REFLECT[n.idx], answer, risk: isRiskText(answer) }
  journal.push(j)
  dlg.phase = 'thinking'; renderDialog()
  try { j.reply = await npcReflect({ npcName: n.data[0], npcRole: n.data[1], question: j.question, answer }) }
  catch { j.reply = 'ขอบคุณที่เล่าให้ฟังนะ การได้พูดสิ่งที่อยู่ในใจออกมาก็เป็นก้าวสำคัญแล้ว' }
  if (dlg !== cur) return
  dlg.phase = 'replied'; renderDialog()
}

async function startMinigame(n) {
  $('dialog').classList.add('hidden')
  dlg = null
  state = 'mini'
  keys.clear(); joy.x = joy.y = 0
  const f = FRAG[n.idx]
  const rev = revealed()
  for (let i = 0; i < f.text.length; i++) rev[f.start + i] = f.text[i]
  await playMinigame(MINIS[n.idx], {
    index: n.idx, total: npcs.length, npcName: n.data[0], npcColor: hex(n.data[2]),
    fragment: f.text, fragStart: f.start, codeLength: CODE.length, revealed: rev,
  })
  n.done = true
  n.g.remove(n.mark)
  const ok = makeLabel('✓', '#10b981', '#fff', 1.1); ok.position.y = 3.8; n.g.add(ok)
  state = 'play'
  renderQuest()
  toast(`ได้รหัสชิ้นที่ ${n.idx + 1} <b>"${esc(f.text)}"</b> จาก ${esc(n.data[0])} — หมอกจางลงอีกนิด`)
  checkGoal()
}

function closeDialog() {
  $('dialog').classList.add('hidden')
  dlg = null
  state = 'play'
}
$('dlg-next').onclick = advanceDialog

function onAction() {
  if (state === 'intro' && !$('overlay').classList.contains('hidden')) { const b = $('btn-start'); if (b) b.click(); return }
  if (state === 'play' && nearNpc) openDialog(nearNpc)
  else if (state === 'dialog' && dlg && !['question', 'reflect', 'thinking'].includes(dlg.phase)) advanceDialog()
}

function checkGoal() {
  if (!allDone()) return
  toast('รหัสครบ 3 ชิ้นแล้ว! ประตูแสงเปิดแล้ว ไปที่ประตูได้เลย (ดูจุดสีทองบนแผนที่)', 5500)
  gate.userData.beam.material.opacity = 0.45
}

function finish() {
  state = 'done'
  $('prompt').classList.add('hidden')
  try { localStorage.setItem(`mindcity_clear_${CH}_${ST}`, '1') } catch {}
  try { parent !== window && parent.postMessage({ type: 'mindcity:key', ch: CH, st: ST, code: STAGE.code }, location.origin) } catch {}
  showOverlay(`
    <span class="chip">ผ่านภารกิจ · ${esc(CHAPTERS[CH].name)} ด่านที่ ${ST}</span>
    <h1>หมอกจางลงแล้ว</h1>
    <p>${esc(STAGE.outro)}</p>
    <div class="key-box"><small>กุญแจผ่านด่าน (นำไปกรอกในช่อง "ยืนยันการผ่านด่าน")</small><div class="key-code" id="key-code">${esc(STAGE.code)}</div></div>
    <div id="ai-report" class="ai-report"></div>
    <div class="row">
      <button class="btn" id="btn-copy">คัดลอกกุญแจ</button>
      <button class="btn ghost" id="btn-again">เดินเล่นต่อ</button>
    </div>`)
  renderReport()
  $('btn-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(STAGE.code); $('btn-copy').textContent = 'คัดลอกแล้ว ✓' }
    catch { $('btn-copy').textContent = 'กรุณาจดรหัสด้วยตนเอง' }
  }
  $('btn-again').onclick = () => { hideOverlay(); state = 'free' }
}

// ─── สรุปบทวิเคราะห์ใจตอนจบด่าน ───────────────────────────────
async function renderReport() {
  const box = $('ai-report')
  const answered = journal.filter(j => j.answer)
  if (!answered.length) {
    box.innerHTML = `<div class="ai-card muted">ด่านนี้เธอข้ามคำถามสะท้อนใจทั้งหมด ลองตอบในด่านถัดไป แล้ว AI จะช่วยสรุปแนวโน้มความรู้สึกให้ดูนะ</div>`
    return
  }
  const risk = answered.some(j => j.risk)
  box.innerHTML = `<div class="ai-card"><span class="thinking"><i></i><i></i><i></i></span> AI กำลังอ่านสิ่งที่แฝงอยู่ในคำตอบของเธอ...</div>`
  let a
  try {
    a = await analyzeGameSession({ chapter: CHAPTERS[CH].name, stage: ST, district: STAGE.district, entries: journal })
  } catch (e) {
    box.innerHTML = `<div class="ai-card muted">ตอนนี้ AI วิเคราะห์ไม่ได้ (${esc(e.message)}) ลองใหม่อีกครั้ง <button class="btn ghost sm" id="ai-retry">ลองใหม่</button></div>`
    const rb = $('ai-retry'); if (rb) rb.onclick = renderReport
    return
  }
  try { localStorage.setItem(`mindcity_reflect_${CH}_${ST}`, JSON.stringify({ at: Date.now(), journal, analysis: a })) } catch {}
  const score = Math.max(0, Math.min(100, Number(a.tendency_score) || 0))
  const tone = a.tendency === 'สูง' ? 'high' : a.tendency === 'ปานกลาง' ? 'mid' : a.tendency === 'ต่ำ' ? 'low' : 'na'
  const dims = Object.entries(a.dimensions || {}).map(([k, v]) => {
    const n = Math.max(0, Math.min(3, Number(v) || 0))
    return `<div class="dim"><span>${esc(k)}</span><div class="bar"><i style="width:${n / 3 * 100}%"></i></div><b>${n}/3</b></div>`
  }).join('')
  const list = arr => (Array.isArray(arr) ? arr : []).map(x => `<li>${esc(typeof x === 'string' ? x : x.name + ' — ' + x.insight)}</li>`).join('')
  box.innerHTML = `<div class="ai-card">
    <h3>บทวิเคราะห์ใจจากคำตอบของเธอ</h3>
    <p>${esc(a.summary || '')}</p>
    <div class="tend ${tone}"><div><small>แนวโน้มความเศร้า</small><b>${esc(a.tendency || '-')}</b></div><div class="meter"><i style="width:${score}%"></i></div></div>
    ${dims ? `<div class="dims">${dims}</div>` : ''}
    ${a.philosophy ? `<h4>สิ่งที่แฝงอยู่ใต้ถ้อยคำ</h4><p>${esc(a.philosophy)}</p>` : ''}
    ${a.themes?.length ? `<h4>ประเด็นที่พบ</h4><ul>${list(a.themes)}</ul>` : ''}
    ${a.strengths?.length ? `<h4>พลังใจที่เธอมี</h4><ul>${list(a.strengths)}</ul>` : ''}
    ${a.suggestion ? `<p class="sugg">${esc(a.suggestion)}</p>` : ''}
    ${(risk || a.risk) ? `<div class="sos">เราสังเกตว่าเธออาจกำลังแบกความรู้สึกที่หนักมาก โปรดคุยกับคนที่ไว้ใจ หรือโทร <b>1323</b> (สายด่วนสุขภาพจิต ฟรี 24 ชม.)</div>` : ''}
    <small class="disc">นี่คือการสะท้อนจาก AI เพื่อให้รู้จักตัวเองมากขึ้น ไม่ใช่การวินิจฉัยโรค หากอยากประเมินอย่างเป็นระบบ ลอง <a href="../pages/selfcheck.html" target="_top">เกมประเมินตัวเอง (2Q · 9Q · 8Q)</a></small>
  </div>`
}

// ─── Physics ────────────────────────────────────────────────────
const RADIUS = 0.55
function collide(p) {
  for (const s of W.solids) {
    if (s.r) {
      const dx = p.x - s.cx, dz = p.z - s.cz, d = Math.hypot(dx, dz), m = s.r + RADIUS
      if (d < m && d > 1e-6) { p.x = s.cx + dx / d * m; p.z = s.cz + dz / d * m }
      continue
    }
    const cx = Math.max(s.minX, Math.min(p.x, s.maxX))
    const cz = Math.max(s.minZ, Math.min(p.z, s.maxZ))
    const dx = p.x - cx, dz = p.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < RADIUS * RADIUS) {
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2), push = RADIUS - d
        p.x += dx / d * push; p.z += dz / d * push
      } else {
        // อยู่ข้างในกล่อง → ดันออกทางด้านที่ใกล้ที่สุด
        const opts = [[s.minX - RADIUS - p.x, 0], [s.maxX + RADIUS - p.x, 0], [0, s.minZ - RADIUS - p.z], [0, s.maxZ + RADIUS - p.z]]
        opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))
        p.x += opts[0][0]; p.z += opts[0][1]
      }
    }
  }
  for (const n of npcs) {
    const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz), m = RADIUS + 0.5
    if (d < m && d > 1e-6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d) }
  }
  const B = W.bounds
  p.x = Math.max(B.minX, Math.min(B.maxX, p.x)); p.z = Math.max(B.minZ, Math.min(B.maxZ, p.z))
}

// ─── Minimap ────────────────────────────────────────────────────
const mm = $('minimap'), mctx = mm.getContext('2d')
const mmBase = document.createElement('canvas'); mmBase.width = mmBase.height = 300
const MM = { x0: -W.half, z0: -W.half - W.RIVER, span: W.size + W.RIVER }
const MK = 300 / MM.span, MX = v => (v - MM.x0) * MK + (300 - W.size * MK) / 2, MZ = v => (v - MM.z0) * MK
{
  const c = mmBase.getContext('2d')
  c.fillStyle = '#5b8fae'; c.fillRect(0, 0, 300, 300)
  c.fillStyle = '#c9a77c'; c.fillRect(MX(-W.half), MZ(W.promenade.minZ), W.size * MK, (W.promenade.maxZ - W.promenade.minZ) * MK)
  c.fillStyle = hex(THEME.road); c.fillRect(MX(-W.half), MZ(-W.half), W.size * MK, W.size * MK)
  for (const b of W.blocks) {
    c.fillStyle = b.park ? '#7cc47f' : (b.lot || '#d5dbe3')
    c.fillRect(MX(b.x - b.size / 2), MZ(b.z - b.size / 2), b.size * MK, b.size * MK)
    c.fillStyle = '#64748b'
    for (const bd of b.buildings) c.fillRect(MX(bd.x - bd.w / 2), MZ(bd.z - bd.d / 2), bd.w * MK, bd.d * MK)
  }
  for (const p of W.props) if (p.t === 'pond' || p.t === 'fountain') { c.fillStyle = '#5fa8cc'; c.beginPath(); c.arc(MX(p.x), MZ(p.z), p.r * MK, 0, Math.PI * 2); c.fill() }
}
function drawMinimap(t) {
  mctx.drawImage(mmBase, 0, 0)
  const dot = (x, z, r, col, stroke = '#fff') => { mctx.beginPath(); mctx.arc(MX(x), MZ(z), r, 0, Math.PI * 2); mctx.fillStyle = col; mctx.fill(); mctx.lineWidth = 2; mctx.strokeStyle = stroke; mctx.stroke() }
  const pulse = 1 + Math.sin(t * 5) * 0.25
  dot(W.goal.x, W.goal.z, (allDone() ? 11 : 8) * (allDone() ? pulse : 1), allDone() ? '#fbbf24' : '#a8a29e')
  for (const s of shards) if (!s.got) dot(s.x, s.z, 6, '#fde047', '#ca8a04')
  for (const n of npcs) dot(n.x, n.z, 7, n.done ? '#10b981' : hex(n.data[2]))
  // ผู้เล่น (ลูกศร)
  mctx.save(); mctx.translate(MX(player.position.x), MZ(player.position.z)); mctx.rotate(-player.rotation.y + Math.PI)
  mctx.beginPath(); mctx.moveTo(0, -11); mctx.lineTo(8, 8); mctx.lineTo(0, 4); mctx.lineTo(-8, 8); mctx.closePath()
  mctx.fillStyle = '#ef4444'; mctx.fill(); mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.stroke(); mctx.restore()
}

// ─── ตึกบังผู้เล่น → จางลงให้มองทะลุ ───────────────────────────
const ray = new THREE.Raycaster()
const _v = new THREE.Vector3(), _dir = new THREE.Vector3()
const OFFS = [[0, 1.9, 0], [0, 0.6, 0], [0.7, 1.2, 0], [-0.7, 1.2, 0], [0, 1.2, 0.8]]
function updateOcclusion(dt) {
  camera.updateMatrixWorld()
  const hitSet = new Set()
  for (const [ox, oy, oz] of OFFS) {
    _v.set(player.position.x + ox, oy, player.position.z + oz)
    _dir.subVectors(_v, camera.position)
    const dist = _dir.length(); _dir.normalize()
    ray.set(camera.position, _dir); ray.far = dist - 0.3
    for (const h of ray.intersectObjects(occBodies, false)) hitSet.add(h.object.userData.occ)
  }
  // ตึกที่อยู่ใกล้และสูงทางด้านกล้อง (กันกรณีรังสีเฉียดขอบ)
  let any = false
  for (const rec of occluders) {
    const target = hitSet.has(rec) ? 0.16 : 1
    if (target < 1) any = true
    if (Math.abs(rec.op - target) < 0.005) continue
    rec.op += (target - rec.op) * Math.min(1, dt * 9)
    if (Math.abs(rec.op - target) < 0.01) rec.op = target
    const fading = rec.op < 0.999
    for (const m of rec.meshes) {
      m.material.transparent = fading
      m.material.opacity = rec.op
      m.material.depthWrite = !fading
      m.castShadow = !fading || rec.op > 0.6
    }
  }
  // เงาโครงร่างผู้เล่นสีอำพัน เมื่อถูกบัง
  const gT = any ? 0.45 : 0
  ghostMat.opacity += (gT - ghostMat.opacity) * Math.min(1, dt * 10)
  ghost.visible = ghostMat.opacity > 0.01
  ghost.children.forEach(m => m.position.copy(m.userData.src.position))
}

// ─── Loop ───────────────────────────────────────────────────────
const clock = new THREE.Clock()
const camTarget = new THREE.Vector3()
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05)
  const t = clock.elapsedTime

  // เคลื่อนที่
  let mx = 0, mz = 0
  if (state === 'play' || state === 'free') {
    if (keys.has('KeyW')) mz -= 1
    if (keys.has('KeyS')) mz += 1
    if (keys.has('KeyA')) mx -= 1
    if (keys.has('KeyD')) mx += 1
    mx += joy.x; mz += joy.y
  }
  const L = Math.hypot(mx, mz)
  const moving = L > 0.08
  if (moving) {
    const sp = 10.5 * Math.min(1, L) / Math.max(1, L)
    const p = player.position
    const next = { x: p.x + mx * sp * dt, z: p.z + mz * sp * dt }
    collide(next)
    p.x = next.x; p.z = next.z
    const target = Math.atan2(mx, mz)
    let d = target - player.rotation.y
    d = Math.atan2(Math.sin(d), Math.cos(d))
    player.rotation.y += d * Math.min(1, dt * 12)
  }
  player.userData.body.position.y = 0.9 + (moving ? Math.abs(Math.sin(t * 12)) * 0.12 : Math.sin(t * 2) * 0.03)

  // NPC idle + ใกล้ NPC
  nearNpc = null
  let best = 3.2
  for (const n of npcs) {
    n.g.userData.body.position.y = 0.9 + Math.sin(t * 2 + n.idx) * 0.03
    n.g.children.forEach(c => { if (c.isSprite && c.position.y > 3.5) c.position.y = 3.8 + Math.sin(t * 3 + n.idx) * 0.12 })
    const d = Math.hypot(player.position.x - n.x, player.position.z - n.z)
    if (d < best) { best = d; nearNpc = n }
  }
  const pr = $('prompt')
  if ((state === 'play' || state === 'free') && nearNpc) {
    pr.innerHTML = IS_TOUCH ? `แตะปุ่ม "คุย" เพื่อคุยกับ ${esc(nearNpc.data[0])}` : `<kbd>E</kbd>คุยกับ ${esc(nearNpc.data[0])}`
    pr.classList.remove('hidden'); $('btn-act').classList.add('pulse')
  } else { pr.classList.add('hidden'); $('btn-act').classList.remove('pulse') }
  setActLabel(state === 'dialog' && dlg && dlg.phase !== 'question' ? 'next' : (state === 'play' || state === 'free') && nearNpc ? 'talk' : '')

  // ชิ้นส่วนแสง
  for (const s of shards) {
    if (s.got) continue
    s.m.rotation.y += dt * 2
    s.m.position.y = 1.2 + Math.sin(t * 3 + s.x) * 0.2
    s.halo.scale.setScalar(1 + Math.sin(t * 4) * 0.12)
    if (state === 'play' && Math.hypot(player.position.x - s.x, player.position.z - s.z) < 1.4) {
      s.got = true; scene.remove(s.m); scene.remove(s.halo); buzz(20)
      toast(`<b>ชิ้นส่วนแสง:</b> ${esc(s.fact)}`)
      renderQuest(); checkGoal()
    }
  }

  // ประตู
  const beam = gate.userData.beam
  beam.rotation.y += dt * 0.5
  if (allDone()) beam.material.opacity = 0.35 + Math.sin(t * 3) * 0.1
  if (state === 'play' && allDone() && Math.hypot(player.position.x - W.goal.x, player.position.z - W.goal.z) < 3) finish()

  // รถ
  for (const c of cars) {
    const u = c.userData
    u.t += u.speed * dt
    if (u.t > W.half + 6) u.t = -W.half - 6
    if (u.t < -W.half - 6) u.t = W.half + 6
    if (u.axis === 'x') { c.position.set(u.t, 0, u.lane); c.rotation.y = u.speed > 0 ? 0 : Math.PI }
    else { c.position.set(u.lane, 0, u.t); c.rotation.y = u.speed > 0 ? -Math.PI / 2 : Math.PI / 2 }
  }

  // น้ำ / ละออง / น้ำพุ / ธง / ป้ายชื่อสถานที่
  for (const wm of waterMats) if (wm.map) { wm.map.offset.x = t * 0.01; wm.map.offset.y = t * 0.004 }
  motes.position.set(camTarget.x, 0, camTarget.z)
  motes.rotation.y = t * 0.02
  for (const o of props3d) { if (o.userData.spin) o.rotation.y = t * 1.5; if (o.userData.flag) o.rotation.y = Math.sin(t * 2) * 0.25 }
  for (const lb of labels3d) { const d = Math.hypot(lb.position.x - player.position.x, lb.position.z - player.position.z); lb.material.opacity = Math.max(0, Math.min(1, (34 - d) / 12)); lb.visible = lb.material.opacity > 0.02 }
  pRing.material.opacity = 0.65 + Math.sin(t * 4) * 0.25

  // กล้อง
  const narrow = innerWidth < innerHeight
  const off = new THREE.Vector3(0, (narrow ? 26 : 20) * camDist, (narrow ? 15 : 14) * camDist)
  camTarget.lerp(player.position, 1 - Math.pow(0.001, dt))
  camera.position.copy(camTarget).add(off)
  camera.lookAt(camTarget.x, camTarget.y + 1, camTarget.z)
  sun.position.set(camTarget.x - 30, 60, camTarget.z + 25)
  sun.target.position.copy(camTarget); sun.target.updateMatrixWorld()
  updateOcclusion(dt)

  if (state !== 'intro') drawMinimap(t)
  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}

camTarget.copy(player.position)
;(document.fonts?.ready || Promise.resolve()).finally(() => {
  intro()
  renderQuest()
  tick()
})

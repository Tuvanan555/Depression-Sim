// ══════════════════════════════════════════════════════════════════
//  สร้างผังเมืองแบบกำหนดผลได้ (seeded) — ใช้ร่วมกันทั้งตัวเกมและแผนที่ด่าน
//  v2: เมือง 6×6 บล็อก · ทางเท้าเดินได้ · ริมน้ำ · สถานที่สำคัญหลายแบบ
// ══════════════════════════════════════════════════════════════════

export function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13; s >>>= 0
    s ^= s >> 17
    s ^= s << 5; s >>>= 0
    return s / 4294967296
  }
}

const PALETTES = {
  1: [0xa3aab5, 0x8f98a6, 0xb7bcc6, 0x7f8897, 0xc4c8cf, 0x9aa3ae],
  2: [0xb5c9e3, 0xa3bad9, 0xc9d8ec, 0x93abcc, 0xdbe6f3, 0xbfcfe0],
  3: [0x6b7aa1, 0x5d6b92, 0x7d8bb0, 0x52608a, 0x8e9bbd, 0x667597],
  4: [0xfcd5b5, 0xf9c09a, 0xa7d8c9, 0xf4e4c1, 0xc9dae8, 0xf6d1d1],
}
const ROOF_HOUSE = [0xb45309, 0x9a3412, 0x7c2d12, 0x475569, 0x3f6b4a]

// ชนิดสถานที่สำคัญ: walk = เดินเข้าไปได้ (ไม่ทึบทั้งบล็อก)
export const LANDMARKS = {
  plaza:      { label: 'ลานน้ำพุ', walk: true, color: '#e7e1d6' },
  pondpark:   { label: 'สวนบึงบัว', walk: true, color: '#86c48a' },
  playground: { label: 'สนามเด็กเล่น', walk: true, color: '#9fd39a' },
  market:     { label: 'ตลาดนัด', walk: true, color: '#e8dcc8' },
  hospital:   { label: 'โรงพยาบาล', walk: true, color: '#dfe7ee' },
  school:     { label: 'โรงเรียน', walk: true, color: '#cfe3c4' },
  cafe:       { label: 'คาเฟ่', walk: true, color: '#eadfd2' },
  library:    { label: 'ห้องสมุด', walk: true, color: '#e3e6ea' },
  park:       { label: 'สวนสาธารณะ', walk: true, color: '#86c48a' },
  goal:       { label: 'สวนประตูแสง', walk: true, color: '#9ad08f' },
}

export function buildWorld(ch, st) {
  const R = rng(ch * 1000 + st * 37 + 11)
  const N = 6, BLOCK = 18, ROAD = 8, WALK = 1.6
  const size = N * BLOCK + (N + 1) * ROAD
  const half = size / 2
  const RIVER = 7 // แนวริมน้ำด้านเหนือ (z < -half)
  const pal = PALETTES[ch] || PALETTES[1]
  const pick = a => a[Math.floor(R() * a.length)]
  const roadC = i => -half + ROAD / 2 + i * (BLOCK + ROAD)
  const blockX = i => -half + ROAD + i * (BLOCK + ROAD) + BLOCK / 2

  // ── กำหนดชนิดบล็อก ──
  const goalBlock = [N - 1 - Math.floor(R() * 2), N - 1 - Math.floor(R() * 2)]
  const kinds = {}
  kinds[goalBlock.join(',')] = 'goal'
  const pool = []
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = `${i},${j}`
    if (!kinds[k] && i + j > 0) pool.push(k)
  }
  for (let k = pool.length - 1; k > 0; k--) { const r = Math.floor(R() * (k + 1)); [pool[k], pool[r]] = [pool[r], pool[k]] }
  ;['plaza', 'pondpark', 'playground', 'market', 'hospital', 'school', 'cafe', 'library', 'park', 'park'].forEach((t, i) => { kinds[pool[i]] = t })

  const blocks = [], solids = [], trees = [], props = [], spots = []
  const rect = (x, z, w, d) => solids.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 })
  const circ = (x, z, r) => solids.push({ cx: x, cz: z, r })
  const bld = (b, o) => { b.buildings.push(o); rect(o.x, o.z, o.w + 0.2, o.d + 0.2) }

  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = blockX(i), z = blockX(j)
    const kind = kinds[`${i},${j}`] || 'city'
    const L = LANDMARKS[kind]
    const b = { i, j, x, z, size: BLOCK, kind, park: ['park', 'pondpark', 'playground', 'goal'].includes(kind), goal: kind === 'goal', label: L?.label || '', lot: L?.color || null, buildings: [] }
    const inner = BLOCK - WALK * 2

    if (kind === 'city') {
      if (R() < 0.22) {
        bld(b, { x, z, w: inner - 1.4, d: inner - 1.4, h: 12 + R() * (ch === 4 ? 8 : 16), color: pick(pal), style: 'tower' })
      } else {
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
          const house = R() < (ch === 1 || ch === 4 ? 0.4 : 0.2)
          const w = 5.2 + R() * 1.2, d = 5.2 + R() * 1.2
          bld(b, { x: x + dx * 3.6, z: z + dz * 3.6, w, d, h: house ? 3 + R() * 1.6 : 4 + R() * (ch === 3 ? 14 : 10), color: pick(pal), style: house ? 'house' : 'shop', roof: pick(ROOF_HOUSE), awning: R() < 0.5 ? pick([0xe11d48, 0x0f766e, 0xd97706, 0x4a7ba6, 0x65a30d]) : null, face: dz })
        }
      }
      // ต้นไม้ริมทางเท้า
      for (const s of [-1, 1]) for (const t of [-5, 5]) {
        if (R() < 0.7) trees.push({ x: x + t, z: z + s * (BLOCK / 2 - WALK / 2), s: 0.7 + R() * 0.25, street: true })
        if (R() < 0.7) trees.push({ x: x + s * (BLOCK / 2 - WALK / 2), z: z + t, s: 0.7 + R() * 0.25, street: true })
      }
    } else if (kind === 'goal' || kind === 'park') {
      const n = kind === 'goal' ? 8 : 12
      for (let k = 0; k < n; k++) {
        const a = R() * Math.PI * 2, r = 5 + R() * 2.6
        trees.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, s: 0.85 + R() * 0.6 })
      }
      props.push({ t: 'path', x, z, w: 2.2, d: inner }, { t: 'path', x, z, w: inner, d: 2.2 })
      if (kind === 'park') {
        props.push({ t: 'bench', x: x + 3, z: z - 1.8, r: 0 }, { t: 'bench', x: x - 3, z: z + 1.8, r: Math.PI })
        props.push({ t: 'flower', x: x + 4, z: z + 4, w: 2.4, d: 2.4, c: pick([0xf472b6, 0xfbbf24, 0xf87171]) })
        spots.push({ x: x - 4, z: z - 4 }, { x: x + 4, z: z - 4 })
      }
    } else if (kind === 'plaza') {
      props.push({ t: 'tiles', x, z, w: inner, d: inner })
      props.push({ t: 'fountain', x, z, r: 2.6 }); circ(x, z, 2.9)
      for (const [dx, dz, r] of [[0, -5, 0], [0, 5, Math.PI], [-5, 0, Math.PI / 2], [5, 0, -Math.PI / 2]]) props.push({ t: 'bench', x: x + dx, z: z + dz, r })
      for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) props.push({ t: 'flower', x: x + dx, z: z + dz, w: 2, d: 2, c: pick([0xf472b6, 0xfbbf24, 0xa3e635, 0xf87171]) })
      spots.push({ x: x - 3.6, z: z + 3.6 }, { x: x + 3.6, z: z - 3.6 })
    } else if (kind === 'pondpark') {
      props.push({ t: 'pond', x, z, r: 4.2 }); circ(x, z, 4.4)
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + R() * 0.3, r = 6.4 + R() * 0.6
        trees.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, s: 0.7 + R() * 0.4 })
      }
      props.push({ t: 'bench', x, z: z + 5.4, r: Math.PI })
      spots.push({ x: x - 5.2, z: z + 1 }, { x: x + 5.2, z: z - 1 })
    } else if (kind === 'playground') {
      props.push({ t: 'sand', x, z, w: inner - 2, d: inner - 2 })
      props.push({ t: 'slide', x: x - 3.5, z: z - 3 }); rect(x - 3.5, z - 3, 1.4, 3.6)
      props.push({ t: 'swing', x: x + 3.5, z: z - 3 }); rect(x + 3.5, z - 3, 3.6, 0.6)
      props.push({ t: 'seesaw', x: x, z: z + 3.5 })
      props.push({ t: 'bench', x: x - 4.5, z: z + 5, r: Math.PI })
      spots.push({ x: x + 3, z: z + 3 }, { x: x - 3, z: z + 2 })
    } else if (kind === 'market') {
      const cols = [0xef4444, 0xf59e0b, 0x10b981, 0x4a7ba6, 0xec4899, 0x8db8d6]
      for (const dz of [-4.2, 0.2, 4.6]) for (const dx of [-4.5, 0, 4.5]) {
        if (dz === 0.2 && dx === 0) continue
        props.push({ t: 'stall', x: x + dx, z: z + dz, c: cols[Math.floor(R() * cols.length)] }); rect(x + dx, z + dz, 2.6, 1.6)
      }
      spots.push({ x, z: z + 0.2 }, { x: x - 2.3, z: z + 2.4 })
    } else if (kind === 'hospital') {
      bld(b, { x, z: z - 2.5, w: inner - 1, d: 8, h: 9, color: 0xf1f5f9, style: 'hospital', sign: 'โรงพยาบาล' })
      props.push({ t: 'tiles', x, z: z + 4.6, w: inner, d: 5 })
      props.push({ t: 'ambulance', x: x + 3.5, z: z + 4.5 }); rect(x + 3.5, z + 4.5, 2.8, 1.4)
      spots.push({ x: x - 3, z: z + 4.6 }, { x, z: z + 5.2 })
    } else if (kind === 'school') {
      bld(b, { x, z: z - 4.4, w: inner - 1, d: 5, h: 7, color: 0xfde68a, style: 'school', sign: 'โรงเรียน', roof: 0xb45309 })
      props.push({ t: 'field', x, z: z + 2.6, w: inner - 1.6, d: 7.2 })
      props.push({ t: 'flag', x: x - 5.5, z: z - 1 })
      spots.push({ x: x + 4, z: z + 2.6 }, { x: x - 3, z: z + 3.4 })
    } else if (kind === 'cafe') {
      bld(b, { x, z: z - 3.4, w: 9, d: 6.4, h: 4.2, color: 0xf5e6d3, style: 'cafe', sign: 'คาเฟ่', awning: 0x0f766e, face: 1 })
      for (const [dx, dz] of [[-3.4, 2.6], [0, 3.2], [3.4, 2.6], [-1.8, 5.6], [1.8, 5.6]]) props.push({ t: 'table', x: x + dx, z: z + dz, c: pick([0xf4b942, 0xef4444, 0x4a7ba6]) })
      trees.push({ x: x - 6, z: z - 5, s: 0.8 }, { x: x + 6, z: z - 5, s: 0.8 })
      spots.push({ x: x + 5.5, z: z + 4 }, { x: x - 5.5, z: z + 4 })
    } else if (kind === 'library') {
      bld(b, { x, z: z - 2, w: inner - 2.4, d: 8.4, h: 8, color: 0xe7e1d6, style: 'library', sign: 'ห้องสมุด' })
      props.push({ t: 'tiles', x, z: z + 5, w: inner, d: 4 })
      props.push({ t: 'statue', x: x - 4.5, z: z + 5 }); circ(x - 4.5, z + 5, 0.7)
      spots.push({ x: x + 3.5, z: z + 5 }, { x: x - 1.5, z: z + 5.4 })
    }
    blocks.push(b)
  }

  // ── จุดวาง NPC/ชิ้นส่วนแสง: ริมถนน + จุดในสถานที่สำคัญ (กระจายทั่วแผนที่) ──
  const cand = []
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    cand.push({ x: roadC(i) + 2.6, z: blockX(j) }, { x: blockX(j), z: roadC(i) + 2.6 })
  }
  for (const s of spots) cand.push(s, s) // เพิ่มน้ำหนักให้สถานที่สำคัญ
  for (let k = cand.length - 1; k > 0; k--) { const r = Math.floor(R() * (k + 1)); [cand[k], cand[r]] = [cand[r], cand[k]] }
  const spawn = { x: roadC(0), z: roadC(0) }
  const goal = { x: blockX(goalBlock[0]), z: blockX(goalBlock[1]) }
  const chosen = []
  const free = p => !solids.some(s => s.r ? Math.hypot(p.x - s.cx, p.z - s.cz) < s.r + 1 : p.x > s.minX - 1 && p.x < s.maxX + 1 && p.z > s.minZ - 1 && p.z < s.maxZ + 1)
  for (const minD of [30, 22, 14, 6]) {
    for (const c of cand) {
      if (chosen.length >= 6) break
      if (!free(c)) continue
      const ds = [spawn, goal, ...chosen].map(p => Math.hypot(p.x - c.x, p.z - c.z))
      if (Math.min(...ds) >= minD && !chosen.includes(c)) chosen.push(c)
    }
    if (chosen.length >= 6) break
  }
  const npcs = chosen.slice(0, 3), shards = chosen.slice(3, 6)

  // ทางเท้าริมน้ำ (เดินได้) อยู่เหนือถนนเส้นบนสุด
  const promenade = { minX: -half, maxX: half, minZ: -half - RIVER + 1.4, maxZ: -half }
  // ม้านั่ง/เสาไฟริมน้ำ
  for (let x = -half + 8; x < half - 4; x += 14) props.push({ t: 'bench', x, z: -half - 2.6, r: Math.PI })

  return {
    N, BLOCK, ROAD, WALK, size, half, RIVER, blocks, solids, trees, props, npcs, shards, spawn, goal, promenade,
    bounds: { minX: -half + 0.8, maxX: half - 0.8, minZ: promenade.minZ + 0.6, maxZ: half - 0.8 },
    roads: Array.from({ length: N + 1 }, (_, i) => roadC(i)),
  }
}

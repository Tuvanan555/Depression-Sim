// แผนที่ด่าน (SVG) — ใช้บนหน้าเว็บของแต่ละด่าน แทนรูปแผนที่เดิม
import { buildWorld } from './world.js'
import { getStage, CHAPTERS } from './stages.js'

const hex = n => '#' + n.toString(16).padStart(6, '0')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function renderStageMap(ch, st) {
  const w = buildWorld(ch, st)
  const stage = getStage(ch, st)
  const th = CHAPTERS[ch]?.theme || CHAPTERS[1].theme
  const h = w.half, top = h + w.RIVER          // แกน z เริ่มจากแม่น้ำด้านบน
  const X = v => (v + h).toFixed(1), Z = v => (v + top).toFixed(1)
  const W_ = w.size, H_ = w.size + w.RIVER
  const R = (x, z, ww, dd, fill, extra = '') => `<rect x="${(x - ww / 2 + h).toFixed(1)}" y="${(z - dd / 2 + top).toFixed(1)}" width="${ww.toFixed(1)}" height="${dd.toFixed(1)}" fill="${fill}" ${extra}/>`
  const T = (x, z, txt, size = 2.6, fill = '#fff', anchor = 'middle') => `<text x="${X(x)}" y="${Z(z)}" font-size="${size}" font-weight="700" fill="${fill}" stroke="#000" stroke-opacity=".5" stroke-width=".5" paint-order="stroke" text-anchor="${anchor}">${esc(txt)}</text>`
  let s = `<svg viewBox="0 0 ${W_} ${H_}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="แผนที่ด่าน" style="width:100%;height:auto;display:block;border-radius:14px;">`
  // แม่น้ำ + ทางเดินริมน้ำ
  s += `<rect width="${W_}" height="${H_}" fill="#5b8fae"/>`
  s += `<path d="M0 ${(w.RIVER * 0.35).toFixed(1)} Q ${W_ / 4} ${(w.RIVER * 0.15).toFixed(1)} ${W_ / 2} ${(w.RIVER * 0.35).toFixed(1)} T ${W_} ${(w.RIVER * 0.35).toFixed(1)}" stroke="#fff" stroke-opacity=".3" stroke-width=".4" fill="none"/>`
  s += R(0, (w.promenade.minZ + w.promenade.maxZ) / 2, w.size, w.promenade.maxZ - w.promenade.minZ, '#c9a77c')
  s += `<rect x="0" y="${Z(-h)}" width="${W_}" height="${w.size}" fill="${hex(th.road)}"/>`
  // เส้นจราจร
  for (const r of w.roads) {
    s += `<line x1="0" y1="${Z(r)}" x2="${W_}" y2="${Z(r)}" stroke="#fff" stroke-opacity=".35" stroke-width=".3" stroke-dasharray="2 2"/>`
    s += `<line x1="${X(r)}" y1="${Z(-h)}" x2="${X(r)}" y2="${H_}" stroke="#fff" stroke-opacity=".35" stroke-width=".3" stroke-dasharray="2 2"/>`
  }
  // บล็อก + อาคาร
  for (const b of w.blocks) {
    s += R(b.x, b.z, b.size, b.size, '#e5e7eb', 'rx="1.5"')
    s += R(b.x, b.z, b.size - 2 * w.WALK, b.size - 2 * w.WALK, b.lot || (b.park ? '#86c48a' : hex(th.ground)), 'rx="1"')
    for (const bd of b.buildings) s += R(bd.x, bd.z, bd.w, bd.d, hex(bd.color), 'rx=".6" stroke="#0003" stroke-width=".3"')
  }
  // ของประดับในสถานที่
  const PC = { path: '#d8cbb3', tiles: '#e7e1d6', sand: '#f1dca7', field: '#6fbf73' }
  for (const p of w.props) {
    if (PC[p.t]) s += R(p.x, p.z, p.w, p.d, PC[p.t], 'rx=".6"')
    else if (p.t === 'fountain' || p.t === 'pond') s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="${p.r}" fill="#5fa8cc" stroke="${p.t === 'fountain' ? '#cbd5e1' : '#4d7c5a'}" stroke-width=".6"/>`
    else if (p.t === 'flower') s += R(p.x, p.z, p.w, p.d, hex(p.c), 'rx=".8" opacity=".85"')
    else if (p.t === 'stall') s += R(p.x, p.z, 2.6, 1.6, hex(p.c), 'rx=".3"')
    else if (p.t === 'table') s += `<circle cx="${X(p.x)}" cy="${Z(p.z)}" r=".7" fill="${hex(p.c)}"/>`
    else if (p.t === 'ambulance') s += R(p.x, p.z, 2.8, 1.4, '#fff', 'stroke="#ef4444" stroke-width=".35"')
    else if (p.t === 'bench') s += R(p.x, p.z, 1.6, 0.5, '#8b5e3c')
  }
  for (const t of w.trees) s += `<circle cx="${X(t.x)}" cy="${Z(t.z)}" r="${(t.s * 1.1).toFixed(1)}" fill="#3f8f4a"/>`
  // ชื่อสถานที่
  for (const b of w.blocks) if (b.label) s += T(b.x, b.z + b.size / 2 - 1.4, b.label, 2.3, '#fff')
  s += T(0, (w.promenade.minZ + w.promenade.maxZ) / 2 + 0.9, 'ทางเดินริมน้ำ', 2.3)
  // ประตูแสง
  s += `<circle cx="${X(w.goal.x)}" cy="${Z(w.goal.z)}" r="3.2" fill="#fde68a" stroke="#f59e0b" stroke-width=".8"/>`
  s += `<rect x="${(w.goal.x + h - 1.1).toFixed(1)}" y="${(w.goal.z + top - 1.6).toFixed(1)}" width="2.2" height="3" rx="1.1" fill="#fff" stroke="#f59e0b" stroke-width=".4"/>`
  // ชิ้นส่วนแสง
  for (const sh of w.shards) { const x = sh.x + h, z = sh.z + top; s += `<path d="M${x.toFixed(1)} ${(z - 2).toFixed(1)} L${(x + 1.4).toFixed(1)} ${z.toFixed(1)} L${x.toFixed(1)} ${(z + 2).toFixed(1)} L${(x - 1.4).toFixed(1)} ${z.toFixed(1)}Z" fill="#fde68a" stroke="#f59e0b" stroke-width=".5"/>` }
  // NPC
  w.npcs.forEach((n, i) => {
    const npc = stage?.npcs[i]
    const col = npc ? hex(npc[2]) : '#7fa8c9'
    s += `<circle cx="${X(n.x)}" cy="${Z(n.z)}" r="2.2" fill="${col}" stroke="#fff" stroke-width=".6"/>`
    s += `<text x="${X(n.x)}" y="${Z(n.z + 0.9)}" font-size="2.4" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text>`
    if (npc) s += T(n.x, n.z - 3, npc[0])
  })
  // จุดเริ่ม
  s += `<circle cx="${X(w.spawn.x)}" cy="${Z(w.spawn.z)}" r="2.4" fill="#ef4444" stroke="#fff" stroke-width=".6"/>`
  s += T(w.spawn.x, w.spawn.z + 5.5, 'จุดเริ่ม', 2.8, '#fff', 'start')
  s += '</svg>'
  return s
}

// ติดตั้งแผนที่ลงในหน้าด่าน: แทนที่รูปภาพใน .map-img-box + เติมรายละเอียดภารกิจ
export function mountStageMap(ch, st) {
  const box = document.querySelector('.map-img-box')
  const stage = getStage(ch, st)
  if (box) box.innerHTML = renderStageMap(ch, st)
  const desc = document.querySelector('.map-desc-text')
  if (desc && stage) {
    desc.innerHTML = `<b>${esc(stage.district)}</b> — ${esc(stage.intro)}<br><br>` +
      `<b>ภารกิจ:</b> คุยกับ ${stage.npcs.map((n, i) => `${i + 1}. ${esc(n[0])}`).join(', ')} — ตอบคำถาม + เล่นมินิเกม เพื่อรับรหัสทีละชิ้น · เก็บชิ้นส่วนแสง 3 ชิ้น · รหัสครบแล้วไปที่ประตูแสง`
  }
}

// components/debrief.js — การ์ดถอดรหัสความรู้หลังผ่านด่าน (Level Debriefing Modal)
// เรียกอัตโนมัติจาก lib/data.js เมื่อผู้เล่นใส่ Secret Code ถูกเป็นครั้งแรก
// เนื้อหาเป็นสื่อการเรียนรู้เชิง CBT Reflection ไม่ใช่การวินิจฉัยหรือบำบัดทางการแพทย์

const REFLECTIONS = {
  1: {
    theme: 'สาเหตุของโรคซึมเศร้า',
    takeaway: 'โรคซึมเศร้าไม่ได้เกิดจากความอ่อนแอ แต่เกิดจากหลายปัจจัยร่วมกัน ทั้งพันธุกรรม สารเคมีในสมอง ความคิด และสภาพแวดล้อม',
    thought: 'ลองสังเกต: ความคิดแบบ "เป็นเพราะฉันอ่อนแอเอง" คือข้อเท็จจริง หรือเป็นความคิดอัตโนมัติที่ใจสร้างขึ้น?',
    try: 'เขียนปัจจัยที่กระทบใจคุณช่วงนี้ 3 ข้อ แล้วขีดฆ่าข้อที่คุณ "ควบคุมไม่ได้" ออก เหลือไว้เฉพาะสิ่งที่ลงมือทำได้',
  },
  2: {
    theme: 'ทักษะทางสังคมและความสัมพันธ์',
    takeaway: 'เมื่อรู้สึกแย่ เรามักถอยห่างจากผู้คน ซึ่งยิ่งทำให้เหงาและมองตัวเองในแง่ลบ ทักษะเล็กๆ อย่างการทักทายหรือขอความช่วยเหลือช่วยตัดวงจรนี้ได้',
    thought: 'ลองสังเกต: ตอนที่คิดว่า "เขาคงรำคาญฉัน" มีหลักฐานอะไรบ้าง และมีคำอธิบายอื่นที่เป็นไปได้ไหม?',
    try: 'ส่งข้อความสั้นๆ ถึงคนที่ไว้ใจ 1 คนวันนี้ เช่น "วันนี้เป็นไงบ้าง" ไม่ต้องรอให้พร้อมที่สุด',
  },
  3: {
    theme: 'อาการของโรคซึมเศร้า',
    takeaway: 'อาการมีหลายกลุ่ม ทั้งอารมณ์ ความคิด แรงจูงใจ ร่างกาย และสัมพันธภาพ การรู้จักสัญญาณช่วยให้ขอความช่วยเหลือได้เร็วขึ้น',
    thought: 'ลองสังเกต: ช่วงนี้อาการกลุ่มไหนเด่นที่สุดสำหรับตัวคุณหรือคนใกล้ตัว และเกิดต่อเนื่องนานกว่า 2 สัปดาห์หรือไม่?',
    try: 'บันทึกอารมณ์ประจำวันสั้นๆ 1 บรรทัดต่อวัน (เช่น 1-5 คะแนน) เพื่อเห็นแบบแผนของตัวเอง',
  },
  4: {
    theme: 'การรับมือและการดูแลใจ',
    takeaway: 'การฟื้นตัวมักมาจากการผสมผสานหลายอย่าง ได้แก่ การรักษาทางการแพทย์ การดูแลตัวเอง และคนรอบข้างที่เข้าใจ การขอความช่วยเหลือคือความกล้าหาญ',
    thought: 'ลองสังเกต: ถ้าเพื่อนสนิทรู้สึกแบบเดียวกับคุณ คุณจะพูดกับเขาอย่างไร แล้วทำไมไม่พูดแบบนั้นกับตัวเอง?',
    try: 'เลือกกิจกรรมดูแลใจเล็กๆ 1 อย่างใน 10 นาทีนี้ เช่น เดินรับแดด ยืดเส้น หรือหายใจลึกๆ 5 รอบ',
  },
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function showDebrief({ chapter, stage, coins = 0 } = {}) {
  const r = REFLECTIONS[chapter]
  if (!r) return
  let stageTitle = ''
  try { stageTitle = window.content?.getChapterById?.(Number(chapter))?.stages?.find(s => s.id === Number(stage))?.title || '' } catch (e) { /* ignore */ }

  document.getElementById('debrief-modal')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'debrief-modal'
  wrap.className = 'gl-backdrop'
  wrap.style.zIndex = 400
  wrap.innerHTML = `
    <div class="gl-modal glass-card debrief" role="dialog" aria-modal="true" aria-label="ถอดรหัสความรู้">
      <div class="gl-head"><h3>${svgIcon('sparkles')} ถอดรหัสความรู้</h3>
        <button class="gl-close" aria-label="ปิด">${svgIcon('x')}</button></div>
      <div class="db-sub">ผ่านด่านแล้ว${stageTitle ? ` · ${esc(stageTitle)}` : ''}${coins ? ` · <b>+${coins} Hope Coins</b>` : ''}</div>
      <div class="db-block"><span class="db-tag">ข้อคิดสำคัญ · ${esc(r.theme)}</span><p>${esc(r.takeaway)}</p></div>
      <div class="db-block"><span class="db-tag">CBT Reflection · สังเกตความคิด</span><p>${esc(r.thought)}</p></div>
      <div class="db-block"><span class="db-tag">ลองทำวันนี้</span><p>${esc(r.try)}</p></div>
      <p class="db-note">สื่อนี้เพื่อการเรียนรู้ ไม่ใช่การวินิจฉัย หากรู้สึกหนักใจ โทร 1323 ได้ฟรีตลอด 24 ชม.</p>
      <button class="btn btn-primary db-ok">เข้าใจแล้ว ไปต่อ</button>
    </div>`
  const close = () => wrap.remove()
  wrap.querySelector('.gl-close').addEventListener('click', close)
  wrap.querySelector('.db-ok').addEventListener('click', close)
  wrap.addEventListener('click', e => { if (e.target === wrap) close() })
  document.body.appendChild(wrap)
}

window.showDebrief = showDebrief

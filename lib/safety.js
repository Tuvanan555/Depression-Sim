// lib/safety.js — สายด่วนสุขภาพจิต + ตัวตรวจข้อความเสี่ยงฝั่ง client
// (การกรองจริงที่บังคับใช้อยู่ที่ฐานข้อมูล — risk_match() ใน sql/migration_phase2.sql
//  ตัวนี้มีไว้แสดงข้อความช่วยเหลือให้ผู้ใช้ทันทีเท่านั้น)

const RISK = /(ฆ่าตัวตาย|อยากตาย|ไม่อยากมีชีวิต|ไม่อยากอยู่ต่อ|ทำร้ายตัวเอง|จบชีวิต|ปลิดชีวิต|suicide|kill myself|end my life|self[- ]?harm|want to die)/i
export const isRisky = text => RISK.test(text || '')

const HOTLINES = [
  { name: 'สายด่วนสุขภาพจิต 1323', desc: 'ฟรี 24 ชั่วโมง', tel: '1323' },
  { name: 'สมาคมสะมาริตันส์แห่งประเทศไทย', desc: 'รับฟังอย่างไม่ตัดสิน', tel: '027136793' },
  { name: 'เหตุฉุกเฉิน 1669', desc: 'เมื่ออยู่ในอันตรายทันที', tel: '1669' },
]

export function showHotline(opts = {}) {
  document.getElementById('hotline-modal')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'hotline-modal'
  wrap.className = 'gl-backdrop'
  wrap.innerHTML = `
    <div class="gl-modal glass-card" role="dialog" aria-modal="true" aria-label="สายด่วนสุขภาพจิต">
      <div class="gl-head"><h3>${svgIcon('life-buoy')} คุณไม่ได้อยู่คนเดียว</h3>
        <button class="gl-close" aria-label="ปิด">${svgIcon('x')}</button></div>
      <p class="hl-msg"></p>
      <div class="hl-list">${HOTLINES.map(h => `
        <a class="hl-row" href="tel:${h.tel}"><span>${svgIcon('life-buoy')}</span>
          <span><b>${h.name}</b><br><small>${h.desc}</small></span></a>`).join('')}</div>
    </div>`
  wrap.querySelector('.hl-msg').textContent = opts.message ||
    'ถ้ารู้สึกหนักใจหรือคิดทำร้ายตัวเอง การพูดคุยกับใครสักคนช่วยได้จริง ติดต่อสายด่วนด้านล่างได้ทันที'
  const close = () => wrap.remove()
  wrap.addEventListener('click', e => { if (e.target === wrap) close() })
  wrap.querySelector('.gl-close').addEventListener('click', close)
  document.body.appendChild(wrap)
}

window.showHotline = showHotline
window.safety = { isRisky, showHotline }

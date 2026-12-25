import { dailyCheckin, buyStreakFreeze, getCheckins, bangkokToday, addDays } from '../lib/streak.js'

const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']
const TH_DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

// <streak-card> — การ์ดสตรีครายวัน: PC = ปฏิทินเต็มเดือน, มือถือ = แถบ 7 วันเลื่อนได้
class StreakCard extends HTMLElement {
  connectedCallback() {
    this.state = null
    this.checkins = new Map()
    this.today = bangkokToday()
    this.viewMonth = this.today.slice(0, 7)   // 'YYYY-MM'
    this.render()
    this.load()
  }

  async load() {
    try {
      this.state = await dailyCheckin()
      if (!this.state?.success) throw new Error(this.state?.error || 'checkin_failed')
      await this.loadMonth()
      this.render()
      this.announce()
    } catch (err) {
      // ตารางยังไม่ถูกสร้าง (ยังไม่ได้รัน migration_phase1.sql) → ซ่อนการ์ดอย่างเงียบๆ
      console.warn('[streak-card]', err?.message || err)
      this.innerHTML = ''
    }
  }

  async loadMonth() {
    const [y, m] = this.viewMonth.split('-').map(Number)
    const first = `${this.viewMonth}-01`
    const last = `${this.viewMonth}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
    // ดึงช่วงกว้างพอสำหรับแถบ 7 วันย้อนหลัง 21 วันด้วย
    const from = [first, addDays(this.today, -21)].sort()[0]
    const to = [last, this.today].sort().pop()
    this.checkins = await getCheckins(from, to)
  }

  announce() {
    const s = this.state
    if (!window.ui?.showToast || s.already_checked_in) return
    if (s.freezes_used > 0) {
      window.ui.showToast(`ใช้ Streak Freeze ${s.freezes_used} ครั้งเพื่อรักษาสตรีคของคุณไว้ ไม่เป็นไรเลยนะ`, 'info')
    } else if (s.streak_broken) {
      window.ui.showToast('เริ่มสตรีคใหม่วันนี้ ไม่ต้องโทษตัวเองนะ การกลับมาก็เก่งแล้ว', 'info')
    } else {
      window.ui.showToast(`เช็กอินสำเร็จ +${s.coins_earned} Hope Coins`, 'success')
    }
    if (s.monthly_freeze_granted) {
      window.ui.showToast('ได้รับโควตา Streak Freeze ประจำเดือนแล้ว', 'success')
    }
  }

  dayCell(iso, extraClass = '') {
    const kind = this.checkins.get(iso)
    const cls = ['sk-day', extraClass, kind === 'checkin' ? 'on' : '', kind === 'freeze' ? 'frozen' : '',
      iso === this.today ? 'today' : ''].filter(Boolean).join(' ')
    const icon = kind === 'checkin' ? svgIcon('flame') : kind === 'freeze' ? svgIcon('snowflake') : ''
    return { cls, icon }
  }

  renderMonth() {
    const [y, m] = this.viewMonth.split('-').map(Number)
    const lead = new Date(y, m - 1, 1).getDay()
    const days = new Date(y, m, 0).getDate()
    let cells = TH_DOW.map(d => `<div class="sk-dow">${d}</div>`).join('')
    cells += '<div></div>'.repeat(lead)
    for (let d = 1; d <= days; d++) {
      const iso = `${this.viewMonth}-${String(d).padStart(2, '0')}`
      const { cls, icon } = this.dayCell(iso)
      cells += `<div class="${cls}" title="${iso}"><span class="sk-num">${d}</span>${icon}</div>`
    }
    return `
      <div class="sk-month">
        <div class="sk-month-head">
          <button class="sk-nav" data-nav="-1" aria-label="เดือนก่อน">${svgIcon('arrow-left')}</button>
          <strong>${TH_MONTHS[m - 1]} ${y + 543}</strong>
          <button class="sk-nav" data-nav="1" aria-label="เดือนถัดไป">${svgIcon('arrow-right')}</button>
        </div>
        <div class="sk-grid">${cells}</div>
      </div>`
  }

  renderWeek() {
    let cells = ''
    for (let i = -20; i <= 0; i++) {
      const iso = addDays(this.today, i)
      const { cls, icon } = this.dayCell(iso)
      const dow = TH_DOW[new Date(iso + 'T00:00:00Z').getUTCDay()]
      cells += `<div class="${cls} sk-pill"><span class="sk-pill-dow">${dow}</span>${icon || '<span class="sk-dot"></span>'}<span class="sk-num">${Number(iso.slice(8))}</span></div>`
    }
    return `<div class="sk-week" id="sk-week">${cells}</div>`
  }

  render() {
    const s = this.state
    this.innerHTML = `
      <section class="streak-card glass-card" aria-label="สตรีครายวัน">
        <div class="sk-top">
          <div class="sk-flame ${s?.streak ? 'lit' : ''}">${svgIcon('flame')}</div>
          <div class="sk-count">
            <div class="sk-count-num">${s ? s.streak : '–'}</div>
            <div class="sk-count-lbl">วันติดต่อกัน${s ? ` · สูงสุด ${s.longest}` : ''}</div>
          </div>
          <div class="sk-wallet">
            <span class="sk-chip coin" title="Hope Coins">${svgIcon('coins')} ${s ? s.coins : '–'}</span>
            <span class="sk-chip ice" title="Streak Freeze ที่มี">${svgIcon('snowflake')} ${s ? s.freezes : '–'}</span>
          </div>
        </div>
        ${s ? this.renderMonth().replace('class="sk-month"', 'class="sk-month sk-desktop"') : ''}
        ${s ? this.renderWeek().replace('class="sk-week"', 'class="sk-week sk-mobile"') : ''}
        <div class="sk-foot">
          <button class="btn btn-sm sk-buy" id="sk-buy" ${s ? '' : 'disabled'}>
            ${svgIcon('snowflake')} ซื้อ Streak Freeze (50 <span class="sk-coin-mini">${svgIcon('coins')}</span>)
          </button>
          <p class="sk-hint">Streak Freeze ช่วยรักษาสตรีคไว้เมื่อลืมเข้าใช้งาน ไม่ต้องกดดันตัวเองนะ</p>
        </div>
      </section>`

    this.querySelector('#sk-buy')?.addEventListener('click', () => this.buy())
    this.querySelectorAll('.sk-nav').forEach(b => b.addEventListener('click', async () => {
      const [y, m] = this.viewMonth.split('-').map(Number)
      const d = new Date(y, m - 1 + Number(b.dataset.nav), 1)
      this.viewMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      try { await this.loadMonth() } catch (e) { console.warn(e) }
      this.render()
    }))
    // แถบ 7 วัน: เลื่อนไปท้ายสุด (วันนี้) ตอนเริ่ม
    const wk = this.querySelector('#sk-week')
    if (wk) wk.scrollLeft = wk.scrollWidth
  }

  async buy() {
    try {
      const r = await buyStreakFreeze()
      if (r.success) {
        this.state.coins = r.coins
        this.state.freezes = r.freezes
        this.render()
        window.ui?.showToast('ซื้อ Streak Freeze สำเร็จ', 'success')
      } else if (r.error === 'not_enough_coins') {
        window.ui?.showToast(`Hope Coins ไม่พอ (ต้องใช้ ${r.need})`, 'error')
      } else if (r.error === 'max_freezes') {
        window.ui?.showToast('มี Streak Freeze ครบจำนวนสูงสุดแล้ว (5)', 'info')
      }
    } catch (e) {
      window.ui?.showToast('ซื้อไม่สำเร็จ: ' + (e.message || e), 'error')
    }
  }
}

customElements.define('streak-card', StreakCard)

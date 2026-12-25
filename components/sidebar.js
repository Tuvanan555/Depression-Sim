// components/sidebar.js  (ชื่อเดิม <app-sidebar> คงไว้เพื่อไม่ต้องแก้ทุกหน้า)
// ─────────────────────────────────────────────────────────────────
//  PC     → Floating Glass Navbar ลอยด้านบน
//  Mobile → Liquid Glass Bottom Nav 5 ปุ่ม (ปุ่มที่ 5 เปิดเมนู "เพิ่มเติม")
//  รวม <glossary-modal> ไว้ที่นี่ เพื่อให้ทุกหน้าที่มีเมนูเปิดสารานุกรมคำศัพท์ได้
// ─────────────────────────────────────────────────────────────────
import './glossary.js'
import '../lib/safety.js'

function pageHref(filename) {
  const loc = window.location.href
  if (loc.includes('/stages/')) return `../../pages/${filename}`
  if (loc.includes('/pages/') || loc.includes('/m/')) return `./${filename}`
  return `./pages/${filename}`
}

function assetHref(path) {
  const loc = window.location.href
  if (loc.includes('/stages/')) return `../../${path}`
  if (loc.includes('/pages/') || loc.includes('/m/')) return `../${path}`
  return `./${path}`
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// ── ลำดับเมนูตามความสำคัญของเส้นทางผู้เรียน ──────────────────────
//  1) หน้าหลัก → 2) แผนที่ด่าน (เล่นเกม) → 3) บทเรียน → 4) ความคืบหน้า  = เส้นทางหลัก
//  desk = แสดงบน Navbar PC · tab = แสดงใน Bottom Nav มือถือ · group = หมวดในเมนู "เพิ่มเติม"
const NAV = [
  { key: 'dashboard',  file: 'dashboard.html',  icon: 'home',           label: 'หน้าหลัก',            desk: true, tab: true },
  { key: 'map',        file: 'map.html',        icon: 'map',            label: 'แผนที่ด่าน',          desk: true, tab: true, also: ['/stages/', 'play.html', 'stage.html'] },
  { key: 'learn',      file: 'learn.html',      icon: 'lightbulb',      label: 'บทเรียน',             desk: true, tab: true },
  { key: 'progress',   file: 'progress.html',   icon: 'trending-up',    label: 'ความคืบหน้า',         desk: true, tab: true, also: ['pretest.html', 'posttest.html'] },
  { key: 'community',  file: 'community.html',  icon: 'heart',          label: 'ชุมชน',               desk: true, group: 'social' },
  { key: 'chat',       file: 'chat.html',       icon: 'message-square', label: 'แชทกับเพื่อน',        group: 'social' },
  { key: 'assessment', file: 'assessment.html', icon: 'clipboard-list', label: 'แบบประเมินสุขภาพใจ',  group: 'care' },
  { key: 'caregiver',  file: 'caregiver.html',  icon: 'handshake',      label: 'คู่มือคนรอบข้าง',     group: 'learn' },
  { key: 'certificate',file: 'certificate.html',icon: 'graduation-cap', label: 'เกียรติบัตร',         group: 'achieve' },
  { key: 'guide',      file: 'guide.html',      icon: 'book-open',      label: 'คู่มือการใช้งาน',     group: 'help' },
]
const GROUPS = [
  { id: 'care',    label: 'ดูแลใจ' },
  { id: 'learn',   label: 'เรียนรู้เพิ่มเติม' },
  { id: 'social',  label: 'เพื่อนและชุมชน' },
  { id: 'achieve', label: 'ความสำเร็จ' },
  { id: 'help',    label: 'ช่วยเหลือ' },
]

function isActive(n) {
  const p = window.location.pathname
  return p.endsWith('/' + n.file) || (n.also || []).some(a => p.includes(a))
}
const cur = n => (isActive(n) ? ' active" aria-current="page' : '')

class AppSidebar extends HTMLElement {
  connectedCallback() {
    this.render()
    this.bind()
    this.loadProfile()
    window.addEventListener('streak:updated', e => this.setWallet(e.detail))
  }

  // เมนูแบบจัดหมวด (ใช้ทั้ง dropdown PC และ sheet มือถือ)
  groupedRows(filter, rowCls) {
    const extra = {
      care: `<button class="${rowCls} hotline" data-action="hotline">${svgIcon('life-buoy')} <span>สายด่วนสุขภาพจิต 1323</span></button>`,
      learn: `<button class="${rowCls}" data-open-glossary="">${svgIcon('search')} <span>สารานุกรมคำศัพท์</span></button>`,
    }
    return GROUPS.map(g => {
      const items = NAV.filter(n => n.group === g.id && filter(n))
        .map(n => `<a href="${pageHref(n.file)}" class="${rowCls}${cur(n)}">${svgIcon(n.icon)} <span>${n.label}</span>${n.key === 'chat' ? '<b class="adm-count msg-count" hidden>0</b>' : ''}</a>`).join('')
      const body = (g.id === 'care' ? extra.care : '') + items + (g.id === 'learn' ? extra.learn : '')
      return body ? `<div class="nav-group" role="group" aria-label="${g.label}"><div class="nav-group-label">${g.label}</div>${body}</div>` : ''
    }).join('')
  }

  render() {
    const inMobile = window.location.pathname.includes('/m/')
    const switchLabel = inMobile ? 'ดูแบบเดสก์ท็อป' : 'ดูแบบมือถือ'

    const links = NAV.filter(n => n.desk).map(n => `
      <a href="${pageHref(n.file)}" class="gn-link${cur(n)}" title="${n.label}" aria-label="${n.label}">${svgIcon(n.icon)}<span>${n.label}</span></a>`).join('')

    const tabs = NAV.filter(n => n.tab).map(n => `
      <a href="${pageHref(n.file)}" class="bn-item${cur(n)}">${svgIcon(n.icon)}<span>${n.label}</span></a>`).join('')

    const moreActive = NAV.some(n => !n.tab && isActive(n)) ? ' active' : ''

    this.innerHTML = `
      <a class="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a>
      <header class="glass-navbar" aria-label="เมนูหลัก">
        <a href="${pageHref('dashboard.html')}" class="gn-brand" aria-label="Depression Sim หน้าหลัก">
          <img src="${assetHref('assets/logo.webp')}" width="34" height="34" alt="">
          <span>Depression Sim</span>
        </a>
        <nav class="gn-links" aria-label="เมนูหลัก">${links}
          <div class="gn-more">
            <button class="gn-link${NAV.some(n => !n.desk && isActive(n)) ? ' active' : ''}" data-action="menu" aria-haspopup="true" aria-expanded="false" aria-controls="gn-drop" title="เมนูเพิ่มเติม">${svgIcon('grid')}<span>เพิ่มเติม</span>${svgIcon('chevron-down')}<span class="adm-dot msg-dot" id="gn-msg-dot" hidden></span></button>
            <div class="gn-drop glass-card" id="gn-drop" hidden>
              ${this.groupedRows(n => !n.desk, 'gn-drop-row')}
            </div>
          </div>
        </nav>
        <div class="gn-right">
          <span class="gn-chip streak" id="gn-streak" title="สตรีคเข้าเรียนต่อเนื่อง (วัน)" hidden>${svgIcon('flame')}<b>0</b><span class="sr-only"> วันติดต่อกัน</span></span>
          <span class="gn-chip coin" id="gn-coins" title="Hope Coins" hidden>${svgIcon('coins')}<b>0</b><span class="sr-only"> Hope Coins</span></span>
          <button class="gn-hotline" data-action="hotline" title="สายด่วนสุขภาพจิต 1323 (ฟรี 24 ชม.)" aria-label="สายด่วนสุขภาพจิต 1323">${svgIcon('life-buoy')}<span>1323</span></button>
          <div class="gn-umenu-wrap">
            <button class="gn-user" data-action="umenu" aria-haspopup="true" aria-expanded="false" aria-controls="gn-umenu" title="บัญชีของฉัน">
              <div class="user-avatar" id="sidebar-avatar">?</div><span class="adm-dot" id="gn-adm-dot" hidden></span>
              <span class="gn-name" id="sidebar-name">…</span>
              ${svgIcon('chevron-down')}
            </button>
            <div class="gn-drop gn-umenu glass-card" id="gn-umenu" hidden>
              <a href="${pageHref('profile.html')}" class="gn-drop-row${isActive({ file: 'profile.html' }) ? ' active" aria-current="page' : ''}">${svgIcon('user')} <span>โปรไฟล์ของฉัน</span></a>
              <a class="gn-drop-row admin" id="gn-admin" href="${assetHref('admin/admin.html')}" hidden>${svgIcon('shield')} <span>Admin Portal</span><b class="adm-count" hidden>0</b></a>
              <button class="gn-drop-row" data-action="theme">${svgIcon('moon')} <span>สลับโหมดสว่าง / มืด</span></button>
              <button class="gn-drop-row" data-action="switchview">${svgIcon('maximize')} <span>${switchLabel}</span></button>
              <div class="nav-sep" role="separator"></div>
              <button class="gn-drop-row danger" data-action="logout">${svgIcon('log-out')} <span>ออกจากระบบ</span></button>
            </div>
          </div>
        </div>
      </header>

      <nav class="bottom-nav" aria-label="เมนูหลักมือถือ">
        ${tabs}
        <button class="bn-item${moreActive}" data-action="more" aria-haspopup="dialog" aria-expanded="false">${svgIcon('grid')}<span>เพิ่มเติม</span><span class="adm-dot" id="bn-adm-dot" hidden></span><span class="adm-dot msg-dot" id="bn-msg-dot" hidden></span></button>
      </nav>

      <div class="more-sheet-backdrop" id="more-backdrop" hidden>
        <div class="more-sheet glass-card" role="dialog" aria-modal="true" aria-label="เมนูเพิ่มเติม">
          <div class="more-grip" aria-hidden="true"></div>
          <a class="more-profile" href="${pageHref('profile.html')}">
            <div class="user-avatar" id="sheet-avatar">?</div>
            <div>
              <div class="more-name" id="sheet-name">…</div>
              <div class="more-wallet"><span id="sheet-streak">0</span> วันติดต่อกัน · <span id="sheet-coins">0</span> Hope Coins</div>
            </div>
          </a>
          ${this.groupedRows(n => !n.tab, 'more-row')}
          <div class="nav-group" role="group" aria-label="บัญชีและการตั้งค่า">
            <div class="nav-group-label">บัญชีและการตั้งค่า</div>
            <a href="${pageHref('profile.html')}" class="more-row">${svgIcon('user')} <span>โปรไฟล์ของฉัน</span></a>
            <a class="more-row" id="sheet-admin" href="${assetHref('admin/admin.html')}" hidden>${svgIcon('shield')} <span>Admin Portal</span><b class="adm-count" hidden>0</b></a>
            <button class="more-row" data-action="theme">${svgIcon('moon')} <span>สลับโหมดสว่าง / มืด</span></button>
            <button class="more-row" data-action="switchview">${svgIcon('maximize')} <span>${switchLabel}</span></button>
            <button class="more-row danger" data-action="logout">${svgIcon('log-out')} <span>ออกจากระบบ</span></button>
          </div>
        </div>
      </div>

      <glossary-modal></glossary-modal>
    `
    this.markMain()
  }

  // ให้ skip link มีปลายทาง: เนื้อหาหลักของหน้า
  markMain() {
    const run = () => {
      if (document.getElementById('main-content')) return
      const main = document.querySelector('.app-main, main, .app-content')
      if (main) { main.id = 'main-content'; if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1') }
    }
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run()
  }

  bind() {
    const backdrop = this.querySelector('#more-backdrop')
    const moreBtn = this.querySelector('[data-action="more"]')
    const drops = {
      menu: [this.querySelector('[data-action="menu"]'), this.querySelector('#gn-drop')],
      umenu: [this.querySelector('[data-action="umenu"]'), this.querySelector('#gn-umenu')],
    }
    const focusables = root => [...root.querySelectorAll('a[href]:not([hidden]), button:not([hidden]):not([disabled])')].filter(el => el.offsetParent !== null)

    const closeDrop = (name, returnFocus) => {
      const [btn, panel] = drops[name]
      if (panel.hidden) return
      panel.hidden = true; btn.setAttribute('aria-expanded', 'false')
      if (returnFocus) btn.focus()
    }
    const openDrop = name => {
      for (const k in drops) if (k !== name) closeDrop(k)
      const [btn, panel] = drops[name]
      panel.hidden = false; btn.setAttribute('aria-expanded', 'true')
      focusables(panel)[0]?.focus()
    }
    const openMore = () => {
      backdrop.hidden = false; moreBtn.setAttribute('aria-expanded', 'true')
      document.body.style.overflow = 'hidden'
      setTimeout(() => focusables(backdrop)[0]?.focus(), 30)
    }
    const closeMore = returnFocus => {
      if (backdrop.hidden) return
      backdrop.hidden = true; moreBtn.setAttribute('aria-expanded', 'false')
      document.body.style.overflow = ''
      if (returnFocus) moreBtn.focus()
    }

    this.addEventListener('click', async e => {
      if (e.target === backdrop) return closeMore(true)
      const el = e.target.closest('[data-action]')
      if (!el) {
        if (e.target.closest('[data-open-glossary]')) { closeMore(); closeDrop('menu') }
        return
      }
      switch (el.dataset.action) {
        case 'more': openMore(); break
        case 'menu': case 'umenu': drops[el.dataset.action][1].hidden ? openDrop(el.dataset.action) : closeDrop(el.dataset.action); break
        case 'theme': this.toggleTheme(); break
        case 'switchview': window.deviceView?.set(window.location.pathname.includes('/m/') ? 'desktop' : 'mobile'); break
        case 'hotline': closeMore(); closeDrop('menu'); window.showHotline?.(); break
        case 'logout': await this.logout(); break
      }
    })

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeMore(true)
        for (const k in drops) if (!drops[k][1].hidden) closeDrop(k, true)
        return
      }
      // ลูกศรขึ้น/ลงในเมนู dropdown
      const panel = [drops.menu[1], drops.umenu[1]].find(p => !p.hidden && p.contains(document.activeElement))
      if (panel && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        const list = focusables(panel), i = list.indexOf(document.activeElement)
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
      }
      // กัก Tab ไว้ใน sheet มือถือ
      if (e.key === 'Tab' && !backdrop.hidden) {
        const list = focusables(backdrop)
        if (!list.length) return
        const first = list[0], last = list[list.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    })
    document.addEventListener('click', e => {
      if (!e.target.closest('.gn-more')) closeDrop('menu')
      if (!e.target.closest('.gn-umenu-wrap')) closeDrop('umenu')
    })
  }

  toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    localStorage.setItem('theme', next)
  }

  async logout() {
    if (!window.auth) return
    try {
      window.ui?.showLoading('กำลังออกจากระบบ...')
      await window.auth.signOut()
    } catch (err) {
      console.error('Logout error:', err)
      window.ui?.hideLoading()
      window.ui?.showToast('เกิดข้อผิดพลาดในการออกจากระบบ', 'error')
    }
  }

  setWallet({ streak, coins } = {}) {
    const set = (id, v) => { const el = this.querySelector(id); if (el && v != null) el.textContent = v }
    if (streak != null) {
      const chip = this.querySelector('#gn-streak')
      if (chip) { chip.hidden = false; chip.querySelector('b').textContent = streak }
      set('#sheet-streak', streak)
    }
    if (coins != null) {
      const chip = this.querySelector('#gn-coins')
      if (chip) { chip.hidden = false; chip.querySelector('b').textContent = coins }
      set('#sheet-coins', coins)
    }
  }

  setAvatar(prof, fallbackName) {
    const name = prof?.display_name || prof?.username || fallbackName
    const initial = esc((name || '?').charAt(0).toUpperCase())
    for (const id of ['sidebar-avatar', 'sheet-avatar']) {
      const el = this.querySelector('#' + id)
      if (!el) continue
      if (prof?.avatar_url) {
        el.textContent = ''
        const img = new Image()
        img.src = prof.avatar_url
        img.alt = ''
        img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;'
        img.onerror = () => { el.textContent = initial }
        el.appendChild(img)
      } else {
        el.textContent = initial
      }
    }
    for (const id of ['sidebar-name', 'sheet-name']) {
      const el = this.querySelector('#' + id)
      if (el) el.textContent = name
    }
  }

  async loadProfile() {
    try {
      if (!window.auth) return
      const user = await window.auth.getUser()
      if (!user) return
      const fallback = user.email?.split('@')[0] || '?'
      this.setAvatar(null, fallback)
      this.startChatAlerts(user.id)

      const prof = await window.profile?.getProfile(user.id)
      if (!prof) return
      this.setAvatar(prof, fallback)
      this.setWallet({ streak: prof.streak_count, coins: prof.hope_coins })
      if (prof.role === 'admin') {
        this.querySelector('#gn-admin').hidden = false
        this.querySelector('#sheet-admin').hidden = false
        this.startAdminAlerts()
      }
    } catch (err) {
      console.warn('Navbar profile load error:', err)
    }
  }
}

// ─── แจ้งเตือนแอดมิน: รายงานจากผู้ใช้ / ข้อความเสี่ยงสูง ───────────
// แสดงตัวเลขบนเมนู Admin Portal + เด้งการ์ดแจ้งเตือนแบบเรียลไทม์ทุกหน้า
AppSidebar.prototype.startAdminAlerts = async function () {
  const sb = window.supabase
  if (!sb?.from || this._admCh) return
  const alertsHref = assetHref('admin/admin.html') + '#alerts'
  for (const id of ['gn-admin', 'sheet-admin']) { const a = this.querySelector('#' + id); if (a) a.href = alertsHref }
  const setCount = n => {
    this._admOpen = n
    this.querySelectorAll('.adm-count').forEach(b => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n })
    for (const id of ['gn-adm-dot', 'bn-adm-dot']) { const d = this.querySelector('#' + id); if (d) d.hidden = !n }
  }
  const recount = async () => {
    const { count, error } = await sb.from('alerts').select('id', { count: 'exact', head: true }).eq('handled', false)
    if (!error) setCount(count || 0)
  }
  await recount()
  // ถ้ามีรายงานค้างอยู่ เด้งเตือนครั้งเดียวต่อการเปิดเว็บ (ไม่ซ้ำทุกหน้า)
  if (this._admOpen && !sessionStorage.getItem('adm-alert-seen') && !location.pathname.includes('/admin/')) {
    sessionStorage.setItem('adm-alert-seen', '1')
    showAdminPopup({ title: 'มีรายงานรอตรวจสอบ', body: `รอจัดการ ${this._admOpen} รายการ`, href: alertsHref, risk: false })
  }
  this._admCh = sb.channel('nav-admin-alerts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, ({ new: a }) => {
      setCount((this._admOpen || 0) + 1)
      if (location.pathname.includes('/admin/')) return // หน้าแอดมินมีระบบแจ้งเตือนของตัวเอง
      const risk = a.kind === 'risk'
      showAdminPopup({
        title: risk ? 'พบข้อความเสี่ยงสูง ต้องตรวจสอบด่วน' : 'มีผู้ใช้รายงานเนื้อหาใหม่',
        body: (a.ref_type === 'post' ? 'โพสต์ในชุมชน' : 'แชทส่วนตัว') + (a.reason ? ' · ' + a.reason : ''),
        href: alertsHref, risk,
      })
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'alerts' }, recount)
    .subscribe()
}

function showAdminPopup({ title, body, href, risk }) {
  let wrap = document.getElementById('adm-pop-wrap')
  if (!wrap) {
    wrap = document.createElement('div'); wrap.id = 'adm-pop-wrap'
    wrap.setAttribute('role', 'status'); wrap.setAttribute('aria-live', 'assertive')
    document.body.appendChild(wrap)
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const card = document.createElement('div')
  card.className = 'adm-pop glass-card' + (risk ? ' risk' : '')
  card.innerHTML = `<div class="adm-pop-ic">${svgIcon(risk ? 'alert-triangle' : 'shield')}</div>
    <div class="adm-pop-tx"><b>${esc(title)}</b><span>${esc(body).slice(0, 140)}</span></div>
    <a class="adm-pop-go" href="${href}">ตรวจสอบ</a>
    <button class="adm-pop-x" aria-label="ปิด">${svgIcon('x')}</button>`
  card.querySelector('.adm-pop-x').onclick = () => card.remove()
  wrap.appendChild(card)
  setTimeout(() => card.remove(), risk ? 20000 : 12000)
}

// ─── แจ้งเตือนข้อความแชทจากเพื่อน (ทุกหน้า) ─────────────────────────
// เก็บเวลาที่ "อ่านแล้ว" ของแต่ละเพื่อนไว้ใน localStorage (ไม่ต้องแก้ฐานข้อมูล)
// หน้า chat.html เรียก window.chatNotify.markSeen() ตอนเปิดห้อง/ได้รับข้อความในห้องที่เปิดอยู่
const chatNotify = window.chatNotify = window.chatNotify || {
  uid: null, current: null, unread: {}, ready: false,
  key() { return 'chat-seen-' + this.uid },
  seen() { try { return JSON.parse(localStorage.getItem(this.key())) || {} } catch { return {} } },
  total() { return Object.values(this.unread).reduce((a, b) => a + b, 0) },
  emit() { window.dispatchEvent(new CustomEvent('chat:unread', { detail: { ...this.unread } })) },
  /** ทำเครื่องหมายว่าอ่านข้อความจากเพื่อนคนนี้แล้ว (ts = เวลาของข้อความล่าสุดที่เห็น) */
  markSeen(fid, uid, ts) {
    if (uid) this.uid = uid
    if (!this.uid || !fid) return
    const s = this.seen()
    const t = Math.max(Date.now(), ts ? Date.parse(ts) || 0 : 0, s[fid] ? Date.parse(s[fid]) : 0)
    s[fid] = new Date(t).toISOString()
    localStorage.setItem(this.key(), JSON.stringify(s))
    if (this.unread[fid]) { delete this.unread[fid]; this.emit() }
  },
}

AppSidebar.prototype.startChatAlerts = async function (uid) {
  const sb = window.supabase
  if (!sb?.from || this._msgCh) return
  chatNotify.uid = uid
  const onChatPage = /\/chat(\.html)?$/.test(location.pathname)
  const chatHref = fid => pageHref('chat.html') + (fid ? '?with=' + encodeURIComponent(fid) : '')
  const baseTitle = document.title.replace(/^\(\d+\+?\)\s*/, '')

  const paint = () => {
    const n = chatNotify.total()
    this.querySelectorAll('.msg-count').forEach(b => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n })
    for (const id of ['gn-msg-dot', 'bn-msg-dot']) { const d = this.querySelector('#' + id); if (d) d.hidden = !n }
    document.title = (n ? `(${n > 99 ? '99+' : n}) ` : '') + baseTitle
  }
  window.addEventListener('chat:unread', paint)

  // ชื่อ/รูปเพื่อน (ใช้ในการ์ดแจ้งเตือน)
  const friends = new Map()
  const loadFriends = async () => {
    const { data } = await sb.rpc('my_friends')
    ;(data || []).forEach(f => friends.set(f.friend_id, f))
  }

  // นับข้อความที่ยังไม่ได้อ่านตอนเปิดหน้า
  const s = chatNotify.seen()
  if (!s._init) { s._init = new Date().toISOString(); localStorage.setItem(chatNotify.key(), JSON.stringify(s)) } // ครั้งแรก: ไม่นับข้อความเก่าทั้งหมด
  const since = new Date(Math.min(...Object.values(s).map(v => Date.parse(v)).filter(n => !isNaN(n)))).toISOString()
  const { data: rows, error } = await sb.from('messages').select('sender_id, created_at')
    .eq('receiver_id', uid).gt('created_at', since).order('created_at', { ascending: false }).limit(300)
  if (!error) {
    for (const r of rows || []) {
      const t = Date.parse(s[r.sender_id] || s._init)
      if (Date.parse(r.created_at) > t && r.sender_id !== chatNotify.current) chatNotify.unread[r.sender_id] = (chatNotify.unread[r.sender_id] || 0) + 1
    }
  }
  chatNotify.ready = true
  paint(); chatNotify.emit()
  loadFriends()

  this._msgCh = sb.channel('nav-chat-' + uid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${uid}` }, async ({ new: m }) => {
      // กำลังเปิดห้องแชทกับคนนี้อยู่และเห็นหน้าจอ → หน้าแชทจัดการเอง ไม่ต้องเตือน
      if (onChatPage && chatNotify.current === m.sender_id && !document.hidden) return
      chatNotify.unread[m.sender_id] = (chatNotify.unread[m.sender_id] || 0) + 1
      chatNotify.emit()
      if (!friends.has(m.sender_id)) await loadFriends()
      const f = friends.get(m.sender_id) || { name: 'เพื่อน' }
      const n = chatNotify.unread[m.sender_id]
      showMsgPopup({ fid: m.sender_id, name: f.name || 'เพื่อน', avatar: f.avatar_url, text: m.content, count: n, href: chatHref(m.sender_id) })
      playPing()
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        try {
          const nt = new Notification(`${f.name || 'เพื่อน'} ส่งข้อความถึงคุณ`, {
            body: String(m.content).slice(0, 120), tag: 'chat-' + m.sender_id, renotify: true,
            icon: assetHref('assets/logo.webp'),
          })
          nt.onclick = () => { window.focus(); location.href = chatHref(m.sender_id); nt.close() }
        } catch { /* บางเบราว์เซอร์ (iOS) ไม่รองรับ */ }
      }
    })
    .subscribe()
}

// การ์ดเด้ง "เพื่อนส่งข้อความ" — ข้อความจากคนเดิมจะรวมเป็นการ์ดเดียว
function showMsgPopup({ fid, name, avatar, text, count, href }) {
  let wrap = document.getElementById('adm-pop-wrap')
  if (!wrap) {
    wrap = document.createElement('div'); wrap.id = 'adm-pop-wrap'
    wrap.setAttribute('role', 'status'); wrap.setAttribute('aria-live', 'polite')
    document.body.appendChild(wrap)
  }
  const sel = `.adm-pop.msg[data-fid="${CSS.escape(fid)}"]`
  let card = wrap.querySelector(sel)
  if (card) { clearTimeout(card._t); card.remove() }
  card = document.createElement('div')
  card.className = 'adm-pop msg glass-card'
  card.dataset.fid = fid
  const ic = avatar
    ? `<img src="${esc(avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : esc((name || '?').charAt(0).toUpperCase())
  card.innerHTML = `<div class="adm-pop-ic">${ic}</div>
    <div class="adm-pop-tx"><b>${esc(name)}${count > 1 ? ` <small>· ${count} ข้อความใหม่</small>` : ''}</b><span>${esc(String(text).slice(0, 120))}</span></div>
    <a class="adm-pop-go" href="${href}">ตอบ</a>
    <button class="adm-pop-x" aria-label="ปิด">${svgIcon('x')}</button>`
  card.querySelector('.adm-pop-x').onclick = () => card.remove()
  wrap.appendChild(card)
  card._t = setTimeout(() => card.remove(), 9000)
}

// เสียงแจ้งเตือนเบาๆ (เล่นได้หลังผู้ใช้เคยคลิกหน้าเว็บแล้วเท่านั้น ตามข้อจำกัดของเบราว์เซอร์)
let _actx = null
function playPing() {
  if (localStorage.getItem('chat-sound') === 'off') return
  try {
    _actx = _actx || new (window.AudioContext || window.webkitAudioContext)()
    if (_actx.state === 'suspended') return
    const t = _actx.currentTime
    ;[[880, 0], [1320, 0.11]].forEach(([f, d]) => {
      const o = _actx.createOscillator(), g = _actx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + d)
      g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.22)
      o.connect(g).connect(_actx.destination); o.start(t + d); o.stop(t + d + 0.25)
    })
  } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
}
// ปลดล็อกเสียงเมื่อผู้ใช้แตะหน้าเว็บครั้งแรก
window.addEventListener('pointerdown', () => {
  try { _actx = _actx || new (window.AudioContext || window.webkitAudioContext)(); _actx.resume() } catch { }
}, { once: true })

customElements.define('app-sidebar', AppSidebar)

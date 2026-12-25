// admin/admin.js — Admin Portal (Email + Password, role = 'admin')
// สิทธิ์จริงบังคับที่ฐานข้อมูล (RLS + is_admin() ใน sql/migration_phase1.sql)
// การตรวจ role ฝั่งนี้มีไว้แสดง/ซ่อน UI เท่านั้น ไม่ใช่ด่านความปลอดภัย
import { supabase } from '../lib/supabase.js'

const $ = sel => document.querySelector(sel)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const fmtDate = d => (d ? new Date(d).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-')
const fmtNum = n => Number(n || 0).toLocaleString('th-TH')

function toast(msg, type = 'success') {
  const box = $('#toast-container')
  const el = document.createElement('div')
  el.className = `toast ${type}`
  el.textContent = msg
  box.appendChild(el)
  setTimeout(() => el.remove(), 3800)
}

const state = { alerts: [], alertChannel: null, me: null, questions: [], users: [], editingId: null }

// ─── Auth ───────────────────────────────────────────────────────
async function currentAdmin() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null
  const { data: prof, error } = await supabase
    .from('users_profile').select('id, username, email, role, is_banned').eq('id', session.user.id).single()
  if (error || !prof || prof.role !== 'admin' || prof.is_banned) return null
  return prof
}

function showLogin(message) {
  $('#view-app').hidden = true
  $('#view-login').hidden = false
  const err = $('#login-error')
  err.hidden = !message
  err.textContent = message || ''
}

async function showApp(admin) {
  state.me = admin
  $('#view-login').hidden = true
  $('#view-app').hidden = false
  $('#adm-who').textContent = admin.email || admin.username
  hydrateIcons()
  await Promise.all([loadQuestions(), loadUsers(), loadAi()])
  await loadAlerts()
  startAlertRealtime()
  // เปิดจากการแจ้งเตือนบนเมนู (#alerts) → ไปที่แท็บแจ้งเตือนทันที
  if (location.hash === '#alerts' || state.alerts.some(x => !x.handled && x.kind === 'risk')) document.querySelector('.adm-tab[data-tab="alerts"]')?.click()
}

$('#login-form').addEventListener('submit', async e => {
  e.preventDefault()
  const btn = $('#login-btn')
  btn.disabled = true
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $('#login-email').value.trim(),
      password: $('#login-password').value,
    })
    if (error) return showLogin('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
    const admin = await currentAdmin()
    if (!admin) {
      await supabase.auth.signOut()
      return showLogin('บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ')
    }
    await showApp(admin)
  } finally {
    btn.disabled = false
  }
})

$('#btn-logout').addEventListener('click', async () => {
  if (state.alertChannel) { supabase.removeChannel(state.alertChannel); state.alertChannel = null }
  await supabase.auth.signOut()
  showLogin()
})
$('#btn-theme').addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  localStorage.setItem('theme', next)
})
document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') || 'light')

// ─── Tabs ───────────────────────────────────────────────────────
document.querySelectorAll('.adm-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.adm-tab').forEach(t => t.classList.toggle('active', t === tab))
  for (const name of ['questions', 'users', 'alerts', 'ai']) $('#tab-' + name).hidden = name !== tab.dataset.tab
}))

// ─── Questions ──────────────────────────────────────────────────
async function loadQuestions() {
  const { data, error } = await supabase.from('questions').select('*')
    .order('test_type').order('chapter_id', { nullsFirst: true }).order('question_order')
  if (error) return toast('โหลดข้อสอบไม่สำเร็จ: ' + error.message, 'error')
  state.questions = (data || []).map(q => ({
    ...q, options: typeof q.options === 'string' ? JSON.parse(q.options || '[]') : (q.options || []),
  }))
  renderQuestions()
}

function filteredQuestions() {
  const type = $('#q-type').value, ch = $('#q-chapter').value, q = $('#q-search').value.trim().toLowerCase()
  return state.questions.filter(x =>
    (!type || x.test_type === type) &&
    (!ch || (ch === 'none' ? x.chapter_id == null : String(x.chapter_id) === ch)) &&
    (!q || x.question_text.toLowerCase().includes(q)))
}

function renderQuestions() {
  const rows = filteredQuestions()
  $('#q-count').textContent = `แสดง ${rows.length} จากทั้งหมด ${state.questions.length} ข้อ`
  $('#q-list').innerHTML = rows.map(q => `
    <article class="adm-q glass-card" data-id="${q.id}">
      <div class="adm-q-head">
        <div class="adm-q-text">
          <div class="adm-q-meta">
            <span class="adm-badge ${q.test_type === 'pre' ? 'amber' : ''}">${q.test_type === 'pre' ? 'Pre-test' : 'Post-test'}</span>
            <span class="adm-badge">${q.chapter_id != null ? 'บทที่ ' + q.chapter_id : 'ไม่ระบุบท'}</span>
            <span class="adm-badge green">ข้อ ${q.question_order}</span>
          </div>
          ${esc(q.question_text)}
        </div>
        <div class="adm-q-actions">
          <button class="btn btn-ghost btn-sm" data-act="edit" aria-label="แก้ไข"><span class="icon" data-icon="pencil"></span></button>
          <button class="btn btn-ghost btn-sm" data-act="del" aria-label="ลบ"><span class="icon" data-icon="trash"></span></button>
        </div>
      </div>
      <ul class="adm-opts">${q.options.map(o => `<li class="${o.correct ? 'correct' : ''}">${o.correct ? '✓ ' : ''}${esc(o.text)}</li>`).join('')}</ul>
      ${q.explanation ? `<div class="adm-expl"><b>เฉลย:</b> ${esc(q.explanation)}</div>` : ''}
    </article>`).join('') || '<p class="adm-count">ไม่พบข้อสอบ</p>'
  hydrateIcons($('#q-list'))
}

for (const id of ['#q-type', '#q-chapter']) $(id).addEventListener('change', renderQuestions)
$('#q-search').addEventListener('input', renderQuestions)

$('#q-list').addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]')
  if (!btn) return
  const id = Number(btn.closest('[data-id]').dataset.id)
  const q = state.questions.find(x => x.id === id)
  if (btn.dataset.act === 'edit') openEditor(q)
  if (btn.dataset.act === 'del') {
    if (!confirm(`ลบข้อสอบข้อนี้ถาวร?\n\n${q.question_text.slice(0, 120)}`)) return
    const { error } = await supabase.from('questions').delete().eq('id', id)
    if (error) return toast('ลบไม่สำเร็จ: ' + error.message, 'error')
    toast('ลบข้อสอบแล้ว')
    loadQuestions()
  }
})

// Editor
function optionRow(text = '', correct = false) {
  const row = document.createElement('div')
  row.className = 'adm-opt'
  row.innerHTML = `
    <input type="radio" name="f-correct" aria-label="เป็นเฉลย" ${correct ? 'checked' : ''}>
    <input class="form-input" type="text" placeholder="ข้อความตัวเลือก" required>
    <button type="button" class="btn btn-ghost btn-sm" data-rm aria-label="ลบตัวเลือก"><span class="icon" data-icon="x"></span></button>`
  row.querySelector('input[type=text]').value = text
  return row
}

function openEditor(q = null) {
  state.editingId = q?.id ?? null
  $('#q-modal-title').textContent = q ? 'แก้ไขข้อสอบ' : 'เพิ่มข้อสอบ'
  $('#f-type').value = q?.test_type ?? 'pre'
  $('#f-chapter').value = q?.chapter_id ?? ''
  $('#f-text').value = q?.question_text ?? ''
  $('#f-expl').value = q?.explanation ?? ''
  const box = $('#f-options')
  box.innerHTML = ''
  const opts = q?.options?.length ? q.options : [{ text: '', correct: true }, { text: '' }, { text: '' }, { text: '' }]
  opts.forEach(o => box.appendChild(optionRow(o.text, !!o.correct)))
  $('#f-order').value = q?.question_order ?? nextOrder()
  $('#f-error').hidden = true
  $('#q-modal').hidden = false
  hydrateIcons(box)
}

function nextOrder() {
  const type = $('#f-type').value, ch = $('#f-chapter').value
  const same = state.questions.filter(x => x.test_type === type && String(x.chapter_id ?? '') === ch)
  return same.reduce((m, x) => Math.max(m, x.question_order), 0) + 1
}

$('#q-add').addEventListener('click', () => openEditor())
$('#f-cancel').addEventListener('click', () => { $('#q-modal').hidden = true })
$('#q-modal').addEventListener('click', e => { if (e.target.id === 'q-modal') $('#q-modal').hidden = true })
$('#f-add-opt').addEventListener('click', () => { $('#f-options').appendChild(optionRow()); hydrateIcons($('#f-options')) })
$('#f-options').addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]')
  if (rm && $('#f-options').children.length > 2) rm.closest('.adm-opt').remove()
})
for (const id of ['#f-type', '#f-chapter']) $(id).addEventListener('change', () => { if (state.editingId == null) $('#f-order').value = nextOrder() })

$('#q-form').addEventListener('submit', async e => {
  e.preventDefault()
  const err = $('#f-error')
  const rows = [...$('#f-options').children]
  const options = rows.map(r => ({ text: r.querySelector('input[type=text]').value.trim(), correct: r.querySelector('input[type=radio]').checked }))
  if (options.some(o => !o.text)) { err.textContent = 'กรอกข้อความตัวเลือกให้ครบ'; err.hidden = false; return }
  if (options.filter(o => o.correct).length !== 1) { err.textContent = 'ต้องเลือกเฉลยให้ครบ 1 ข้อ'; err.hidden = false; return }

  const payload = {
    test_type: $('#f-type').value,
    chapter_id: $('#f-chapter').value === '' ? null : Number($('#f-chapter').value),
    question_order: Number($('#f-order').value),
    question_text: $('#f-text').value.trim(),
    options,
    explanation: $('#f-expl').value.trim() || null,
  }
  $('#f-save').disabled = true
  const { error } = state.editingId == null
    ? await supabase.from('questions').insert(payload)
    : await supabase.from('questions').update(payload).eq('id', state.editingId)
  $('#f-save').disabled = false
  if (error) {
    err.textContent = error.code === '23505'
      ? 'ลำดับข้อนี้ซ้ำกับข้อที่มีอยู่แล้วในประเภท/บทเดียวกัน — เปลี่ยนเลขลำดับ'
      : 'บันทึกไม่สำเร็จ: ' + error.message
    err.hidden = false
    return
  }
  $('#q-modal').hidden = true
  toast('บันทึกข้อสอบแล้ว')
  loadQuestions()
})

// ─── Users ──────────────────────────────────────────────────────
async function loadUsers() {
  const { data, error } = await supabase.from('users_profile')
    .select('id, username, display_name, email, role, is_banned, streak_count, hope_coins, created_at')
    .order('created_at', { ascending: false }).limit(1000)
  if (error) return toast('โหลดผู้ใช้ไม่สำเร็จ: ' + error.message, 'error')
  state.users = data || []
  renderUsers()
}

function renderUsers() {
  const q = $('#u-search').value.trim().toLowerCase()
  const rows = state.users.filter(u => !q || [u.username, u.display_name, u.email].some(v => (v || '').toLowerCase().includes(q)))
  $('#u-count').textContent = `แสดง ${rows.length} จาก ${state.users.length} บัญชี`
  $('#u-body').innerHTML = rows.map(u => {
    const self = u.id === state.me.id
    return `<tr data-id="${u.id}">
      <td><b>${esc(u.display_name || u.username)}</b> ${u.role === 'admin' ? '<span class="adm-badge amber">admin</span>' : ''}</td>
      <td>${esc(u.email || '-')}</td>
      <td>${fmtNum(u.streak_count)}</td>
      <td>${fmtNum(u.hope_coins)}</td>
      <td>${fmtDate(u.created_at)}</td>
      <td>${u.is_banned ? '<span class="adm-badge red">ถูกแบน</span>' : '<span class="adm-badge green">ปกติ</span>'}</td>
      <td class="actions">
        <button class="btn btn-ghost btn-sm" data-act="coins">+ เหรียญ</button>
        ${u.email ? '<button class="btn btn-ghost btn-sm" data-act="reset">Reset Password</button>' : ''}
        ${self ? '' : `<button class="btn btn-sm ${u.is_banned ? 'btn-primary' : 'btn-ghost'}" data-act="ban">${u.is_banned ? 'ปลดแบน' : 'แบน'}</button>`}
      </td></tr>`
  }).join('') || '<tr><td colspan="7">ไม่พบผู้ใช้</td></tr>'
}

$('#u-search').addEventListener('input', renderUsers)
$('#u-refresh').addEventListener('click', loadUsers)

$('#u-body').addEventListener('click', async e => {
  const btn = e.target.closest('[data-act]')
  if (!btn) return
  const u = state.users.find(x => x.id === btn.closest('tr').dataset.id)
  if (btn.dataset.act === 'ban') {
    const ban = !u.is_banned
    if (!confirm(`${ban ? 'แบน' : 'ปลดแบน'}ผู้ใช้ "${u.username}" ?`)) return
    const { error } = await supabase.rpc('admin_set_ban', { p_user: u.id, p_banned: ban })
    if (error) return toast('ไม่สำเร็จ: ' + error.message, 'error')
    toast(ban ? 'แบนผู้ใช้แล้ว' : 'ปลดแบนแล้ว')
    loadUsers()
  }
  if (btn.dataset.act === 'coins') {
    const v = prompt(`เพิ่มเหรียญให้ "${u.username}" (ปัจจุบัน ${u.hope_coins || 0})\nใส่จำนวน (ใส่ค่าติดลบเพื่อหักเหรียญ):`, '100')
    if (v === null) return
    const n = parseInt(v, 10)
    if (!Number.isInteger(n) || n === 0 || Math.abs(n) > 100000) return toast('จำนวนไม่ถูกต้อง', 'error')
    const { error } = await supabase.rpc('admin_add_coins', { p_user: u.id, p_amount: n })
    if (error) return toast('ไม่สำเร็จ: ' + error.message, 'error')
    toast(`${n > 0 ? 'เพิ่ม' : 'หัก'}เหรียญ ${Math.abs(n)} แล้ว`)
    loadUsers()
  }
  if (btn.dataset.act === 'reset') {
    if (!confirm(`ส่งอีเมลรีเซ็ตรหัสผ่านไปที่ ${u.email} ?`)) return
    // ผู้ใช้ตั้งรหัสใหม่เองผ่านลิงก์ในอีเมล — แอดมินไม่เคยเห็นรหัสผ่าน
    const redirectTo = new URL('../pages/auth/reset-password.html', location.href).href
    const { error } = await supabase.auth.resetPasswordForEmail(u.email, { redirectTo })
    if (error) return toast('ส่งอีเมลไม่สำเร็จ: ' + error.message, 'error')
    toast('ส่งอีเมลรีเซ็ตรหัสผ่านแล้ว')
  }
})

// ─── AI usage ───────────────────────────────────────────────────
async function loadAi() {
  const { data, error } = await supabase.rpc('admin_ai_usage_summary')
  if (error) return toast('โหลดสถิติ AI ไม่สำเร็จ: ' + error.message, 'error')
  const rows = data || []
  const msgs = rows.reduce((n, r) => n + Number(r.messages), 0)
  const toks = rows.reduce((n, r) => n + Number(r.tokens), 0)
  $('#ai-stats').innerHTML = `
    <div class="adm-stat glass-card"><b>${fmtNum(msgs)}</b><span>ข้อความทั้งหมด</span></div>
    <div class="adm-stat glass-card"><b>${fmtNum(toks)}</b><span>Token ที่ใช้ทั้งหมด</span></div>
    <div class="adm-stat glass-card"><b>${fmtNum(rows.length)}</b><span>ผู้ใช้ที่เคยคุยกับ AI</span></div>
    <div class="adm-stat glass-card"><b>${rows.length ? fmtNum(Math.round(toks / Math.max(msgs, 1))) : 0}</b><span>Token เฉลี่ย / ข้อความ</span></div>`
  $('#ai-body').innerHTML = rows.map(r => `<tr>
    <td><b>${esc(r.username || '-')}</b></td><td>${esc(r.email || '-')}</td>
    <td class="num">${fmtNum(r.messages)}</td><td class="num">${fmtNum(r.tokens)}</td><td>${fmtDate(r.last_used)}</td></tr>`).join('')
    || '<tr><td colspan="5">ยังไม่มีการใช้งาน</td></tr>'
}

// ─── Alerts / moderation ────────────────────────────────────────
async function loadAlerts() {
  let q = supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(200)
  if (!$('#al-all').checked) q = q.eq('handled', false)
  const { data, error } = await q
  if (error) return toast('โหลดการแจ้งเตือนไม่สำเร็จ (ยังไม่ได้รัน migration_phase2.sql?): ' + error.message, 'error')
  state.alerts = data || []
  renderAlerts()
}

function renderAlerts() {
  const open = state.alerts.filter(a => !a.handled).length
  const badge = $('#alert-badge')
  badge.hidden = open === 0
  badge.textContent = open
  $('#al-count').textContent = `${state.alerts.length} รายการ · รอจัดการ ${open}`
  const who = id => { const u = state.users.find(x => x.id === id); return u ? (u.email || u.username) : '-' }
  $('#al-list').innerHTML = state.alerts.map(a => `
    <article class="adm-q glass-card" data-id="${a.id}">
      <div class="adm-q-head"><div class="adm-q-text">
        <div class="adm-q-meta">
          <span class="adm-badge ${a.kind === 'risk' ? 'red' : 'amber'}">${a.kind === 'risk' ? 'ข้อความเสี่ยงสูง' : 'ผู้ใช้รายงาน'}</span>
          <span class="adm-badge">${a.ref_type === 'post' ? 'โพสต์' : 'แชทส่วนตัว'} #${a.ref_id}</span>
          ${a.handled ? '<span class="adm-badge green">จัดการแล้ว</span>' : ''}
        </div>
        ${esc(a.excerpt)}
      </div></div>
      <div class="adm-expl">${esc(a.reason || '')} · เจ้าของเนื้อหา: ${esc(who(a.user_id))}${a.reporter_id ? ' · ผู้รายงาน: ' + esc(who(a.reporter_id)) : ''} · ${fmtDate(a.created_at)}</div>
      ${a.handled ? '' : `<div class="adm-q-actions" style="margin-top:10px">
        ${a.ref_type === 'post' ? '<button class="btn btn-sm btn-ghost" data-mod="delete">ลบโพสต์</button>' : ''}
        ${a.ref_type === 'post' && a.kind === 'risk' ? '<button class="btn btn-sm btn-ghost" data-mod="approve">อนุมัติให้แสดง</button>' : ''}
        ${a.user_id ? '<button class="btn btn-sm btn-ghost" data-mod="ban">แบนเจ้าของ</button>' : ''}
        <button class="btn btn-sm btn-primary" data-mod="dismiss">ปิดเรื่อง</button>
      </div>`}
    </article>`).join('') || '<p class="adm-count">ไม่มีรายการ</p>'
}

$('#al-all').addEventListener('change', loadAlerts)
$('#al-refresh').addEventListener('click', loadAlerts)
$('#al-list').addEventListener('click', async e => {
  const btn = e.target.closest('[data-mod]')
  if (!btn) return
  const a = state.alerts.find(x => x.id === Number(btn.closest('[data-id]').dataset.id))
  const act = btn.dataset.mod
  if (act === 'ban') {
    if (!confirm('แบนเจ้าของเนื้อหานี้?')) return
    const { error } = await supabase.rpc('admin_set_ban', { p_user: a.user_id, p_banned: true })
    if (error) return toast('แบนไม่สำเร็จ: ' + error.message, 'error')
    toast('แบนผู้ใช้แล้ว'); return loadUsers()
  }
  if (act === 'delete' && !confirm('ลบโพสต์นี้ถาวร?')) return
  const { error } = await supabase.rpc('admin_moderate', { p_alert: a.id, p_action: act })
  if (error) return toast('ไม่สำเร็จ: ' + error.message, 'error')
  toast('จัดการเรียบร้อย')
  loadAlerts()
})

// แจ้งเตือนแบบเรียลไทม์เมื่อมีรายงาน/ข้อความเสี่ยงสูงเข้ามาใหม่
function startAlertRealtime() {
  if (state.alertChannel) return
  state.alertChannel = supabase.channel('admin-alerts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, ({ new: a }) => {
      toast(a.kind === 'risk' ? 'พบข้อความเสี่ยงสูง ต้องตรวจสอบด่วน' : 'มีผู้ใช้รายงานเนื้อหาใหม่', 'error')
      loadAlerts()
    })
    .subscribe()
}

// ─── Boot ───────────────────────────────────────────────────────
;(async () => {
  hydrateIcons()
  const admin = await currentAdmin()
  if (admin) await showApp(admin)
  else showLogin()
})()

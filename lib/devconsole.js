// lib/devconsole.js
// ─────────────────────────────────────────────────────────────────
//  Hidden dev/QA command console — not linked from any UI, not documented
//  on the site. Opens with Tab (only when no input/element is focused,
//  so normal keyboard tab-navigation in forms is never affected).
//  Type /help once it's open to see the command list.
// ─────────────────────────────────────────────────────────────────
import { supabase } from './supabase.js'

const STAGE_COUNTS = { 1: 9, 2: 3, 3: 5, 4: 8 }
const CHAPTERS = [1, 2, 3, 4]

let isOpen = false
let bar = null
let input = null
let log = null

function getRootPrefix() {
  const href = window.location.href
  if (href.includes('/stages/')) return '../../pages/'
  if (href.includes('/pages/') || href.includes('/m/')) return './'
  return './pages/'
}

function ensureUI() {
  if (bar) return
  bar = document.createElement('div')
  bar.id = '__devconsole'
  bar.style.cssText = `
    position:fixed; top:0; left:0; right:0; z-index:999999;
    display:none; flex-direction:column;
    background:rgba(15,15,20,0.96); backdrop-filter:blur(6px);
    border-bottom:1px solid #3a3a45; font-family:'Consolas','Courier New',monospace;
    box-shadow:0 4px 24px rgba(0,0,0,0.5);
  `
  bar.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;padding:10px 14px;">
      <span style="color:#7dd3fc;font-weight:700;">›</span>
      <input id="__devconsole_input" autocomplete="off" spellcheck="false"
        style="flex:1;background:transparent;border:none;outline:none;color:#e5e7eb;font-family:inherit;font-size:14px;" />
    </div>
    <div id="__devconsole_log" style="max-height:160px;overflow-y:auto;padding:0 14px 10px 34px;color:#9ca3af;font-size:12.5px;line-height:1.6;white-space:pre-wrap;"></div>
  `
  document.body.appendChild(bar)
  input = bar.querySelector('#__devconsole_input')
  log = bar.querySelector('#__devconsole_log')

  input.addEventListener('keydown', async (e) => {
    e.stopPropagation()
    if (e.key === 'Enter') {
      const raw = input.value.trim()
      if (!raw) return
      printLine('› ' + raw, '#e5e7eb')
      input.value = ''
      await runCommand(raw)
    } else if (e.key === 'Escape') {
      closeConsole()
    }
  })
}

function printLine(text, color) {
  const line = document.createElement('div')
  line.style.color = color || '#9ca3af'
  line.textContent = text
  log.appendChild(line)
  log.scrollTop = log.scrollHeight
}

// หน้าเว็บโหลดข้อมูลครั้งเดียวตอน init() — คำสั่งที่แก้ข้อมูลต้อง reload หน้าถึงจะเห็นผลจริง
function reloadSoon() {
  printLine('reloading page to refresh stats...', '#7dd3fc')
  setTimeout(() => window.location.reload(), 900)
}

function openConsole() {
  ensureUI()
  isOpen = true
  bar.style.display = 'flex'
  input.value = ''
  input.focus()
}

function closeConsole() {
  if (!bar) return
  isOpen = false
  bar.style.display = 'none'
  input.blur()
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    if (isOpen) { e.preventDefault(); return }
    const active = document.activeElement
    const nothingFocused = !active || active === document.body || active === document.documentElement
    if (nothingFocused) {
      e.preventDefault()
      openConsole()
    }
  } else if (e.key === 'Escape' && isOpen) {
    closeConsole()
  }
})

// ── Helpers ─────────────────────────────────────────────────────
async function getCurrentUser() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.user || null
}

async function getPlaySession(userId) {
  const { data, error } = await supabase.from('users_profile').select('play_session').eq('id', userId).single()
  if (error) console.warn('[devconsole] getPlaySession: falling back to session 1:', error)
  return data?.play_session || 1
}

// ทุก helper คืนค่า null เมื่อสำเร็จ หรือ error message (string) เมื่อไม่สำเร็จ — เพื่อให้ผู้เรียกเช็คและแสดงผลได้จริง
async function completeAllStagesInChapter(userId, chapterId) {
  const total = STAGE_COUNTS[chapterId] || 0
  const rows = []
  for (let st = 1; st <= total; st++) {
    rows.push({
      user_id: userId, chapter_id: chapterId, stage_id: st,
      completed: true, code_used: 'DEVCONSOLE', completed_at: new Date().toISOString()
    })
  }
  if (!rows.length) return null
  const { error } = await supabase.from('user_progress').upsert(rows, { onConflict: 'user_id,chapter_id,stage_id' })
  return error ? error.message : null
}

async function insertPerfectPosttest(userId, chapterId, playSession) {
  let total = 5
  try {
    const q = await window.data.getTestQuestions('post', chapterId)
    if (q?.length) total = q.length
  } catch (e) { /* use default */ }
  const { error } = await supabase.from('test_results').insert({
    user_id: userId, chapter_id: chapterId, test_type: 'post',
    score: total, total, play_session: playSession, answers: []
  })
  return error ? error.message : null
}

async function insertPerfectPretest(userId, playSession) {
  let total = 10
  try {
    const q = await window.data.getTestQuestions('pre')
    if (q?.length) total = q.length
  } catch (e) { /* use default */ }
  const { error } = await supabase.from('test_results').insert({
    user_id: userId, chapter_id: null, test_type: 'pre',
    score: total, total, play_session: playSession, answers: []
  })
  return error ? error.message : null
}

// ── Commands ────────────────────────────────────────────────────
const HELP_TEXT = `commands:
  /help                      show this list
  /whoami                    show current user id + email
  /pass all                  perfect pretest + complete every stage + perfect post-test for all 4 chapters (fully unlocks everything)
  /pass all nopre            same as /pass all, but leaves the pre-test UNDONE on purpose (UI stays gated until pre-test is completed)
  /pass all nofinal          same as /pass all, but leaves the final comprehensive exam UNDONE on purpose (something is still left to do)
  /pass chapter <n>          complete all stages + perfect post-test of chapter n only
  /pass stage <ch> <st>      complete a single stage
  /pretest skip              mark pre-test as done (perfect score)
  /pretest result            mark pre-test as done (perfect score) and jump straight to its "test complete" result screen
  /posttest <n>              record a perfect post-test result for chapter n
  /posttest final            record a perfect final (comprehensive) exam result
  /reset                     start a new play session (like the replay button)
  /goto <page> [chapter]     navigate: dashboard|map|progress|pretest|posttest|guide|assessment (add a chapter number for posttest)
  /debug                     print pretest/stage/post-test state per chapter + live checkChapterAccess results
  /clear                     clear this log`

async function runCommand(raw) {
  const parts = raw.split(/\s+/)
  const cmd = parts[0].toLowerCase()

  try {
    if (cmd === '/help') {
      printLine(HELP_TEXT)
      return
    }

    if (cmd === '/clear') {
      log.innerHTML = ''
      return
    }

    if (cmd === '/whoami') {
      const user = await getCurrentUser()
      printLine(user ? `${user.id}  (${user.email || 'no email'})` : 'not logged in', '#facc15')
      return
    }

    if (cmd === '/goto') {
      const target = (parts[1] || 'dashboard').toLowerCase()
      const map = {
        dashboard: 'dashboard.html', map: 'map.html', progress: 'progress.html',
        pretest: 'pretest.html', posttest: 'posttest.html', guide: 'guide.html',
        assessment: 'assessment.html'
      }
      const file = map[target]
      if (!file) { printLine('unknown page: ' + target, '#f87171'); return }
      let url = getRootPrefix() + file
      if (target === 'posttest' && parts[2]) url += '?chapter=' + parseInt(parts[2], 10)
      window.location.href = url
      return
    }

    const user = await getCurrentUser()
    if (!user) { printLine('error: not logged in', '#f87171'); return }

    if (cmd === '/pass' && parts[1]?.toLowerCase() === 'all') {
      const skipPretest = parts[2]?.toLowerCase() === 'nopre'
      const skipFinal = parts[2]?.toLowerCase() === 'nofinal'
      printLine('running...', '#facc15')
      const playSession = await getPlaySession(user.id)

      if (!skipPretest) {
        const { error: profErr } = await supabase.from('users_profile').update({ pretest_done: true }).eq('id', user.id)
        if (profErr) { printLine('error updating profile: ' + profErr.message, '#f87171'); return }
        const preErr = await insertPerfectPretest(user.id, playSession)
        if (preErr) printLine('warn (pretest result): ' + preErr, '#facc15')
      }

      for (const ch of CHAPTERS) {
        const stageErr = await completeAllStagesInChapter(user.id, ch)
        if (stageErr) printLine(`warn (chapter ${ch} stages): ` + stageErr, '#facc15')
        const postErr = await insertPerfectPosttest(user.id, ch, playSession)
        if (postErr) printLine(`warn (chapter ${ch} post-test): ` + postErr, '#facc15')
      }

      if (!skipFinal) {
        const finalErr = await insertPerfectPosttest(user.id, null, playSession)
        if (finalErr) printLine('warn (final exam): ' + finalErr, '#facc15')
      }

      if (skipPretest) {
        printLine('done: all stages + all post-tests + final exam completed (full marks) — pre-test left UNDONE on purpose, so the UI will still gate/redirect to pre-test until it is completed', '#4ade80')
      } else if (skipFinal) {
        printLine('done: pretest + all stages + all post-tests completed (full marks) — final comprehensive exam left UNDONE on purpose, so there is still something to complete', '#4ade80')
      } else {
        printLine('done: pretest + all stages + all post-tests + final exam completed (full marks) — every chapter should now be unlocked', '#4ade80')
      }
      reloadSoon()
      return
    }

    if (cmd === '/pass' && parts[1]?.toLowerCase() === 'chapter') {
      const ch = parseInt(parts[2], 10)
      if (!STAGE_COUNTS[ch]) { printLine('usage: /pass chapter <1-4>', '#f87171'); return }
      printLine('running...', '#facc15')
      const playSession = await getPlaySession(user.id)
      const stageErr = await completeAllStagesInChapter(user.id, ch)
      if (stageErr) { printLine('error (stages): ' + stageErr, '#f87171'); return }
      const postErr = await insertPerfectPosttest(user.id, ch, playSession)
      if (postErr) { printLine('error (post-test): ' + postErr, '#f87171'); return }
      printLine(`done: chapter ${ch} stages + post-test completed`, '#4ade80')
      reloadSoon()
      return
    }

    if (cmd === '/pass' && parts[1]?.toLowerCase() === 'stage') {
      const ch = parseInt(parts[2], 10)
      const st = parseInt(parts[3], 10)
      if (!ch || !st) { printLine('usage: /pass stage <chapter> <stage>', '#f87171'); return }
      const { error } = await supabase.from('user_progress').upsert({
        user_id: user.id, chapter_id: ch, stage_id: st,
        completed: true, code_used: 'DEVCONSOLE', completed_at: new Date().toISOString()
      }, { onConflict: 'user_id,chapter_id,stage_id' })
      if (error) { printLine('error: ' + error.message, '#f87171'); return }
      printLine(`done: chapter ${ch} stage ${st} completed`, '#4ade80')
      reloadSoon()
      return
    }

    if (cmd === '/pretest' && parts[1]?.toLowerCase() === 'skip') {
      const playSession = await getPlaySession(user.id)
      const { error: profErr } = await supabase.from('users_profile').update({ pretest_done: true }).eq('id', user.id)
      if (profErr) { printLine('error: ' + profErr.message, '#f87171'); return }
      const preErr = await insertPerfectPretest(user.id, playSession)
      if (preErr) { printLine('error: ' + preErr, '#f87171'); return }
      printLine('done: pretest marked complete', '#4ade80')
      reloadSoon()
      return
    }

    if (cmd === '/pretest' && parts[1]?.toLowerCase() === 'result') {
      const playSession = await getPlaySession(user.id)
      const { error: profErr } = await supabase.from('users_profile').update({ pretest_done: true }).eq('id', user.id)
      if (profErr) { printLine('error: ' + profErr.message, '#f87171'); return }
      const preErr = await insertPerfectPretest(user.id, playSession)
      if (preErr) { printLine('error: ' + preErr, '#f87171'); return }
      printLine('done: pretest marked complete — jumping to the "ทำแบบทดสอบเสร็จสิ้น!" result screen', '#4ade80')
      setTimeout(() => { window.location.href = getRootPrefix() + 'pretest.html?result=1' }, 600)
      return
    }

    if (cmd === '/posttest' && parts[1]?.toLowerCase() === 'final') {
      const playSession = await getPlaySession(user.id)
      const finalErr = await insertPerfectPosttest(user.id, null, playSession)
      if (finalErr) { printLine('error: ' + finalErr, '#f87171'); return }
      printLine('done: final (comprehensive) exam recorded', '#4ade80')
      reloadSoon()
      return
    }

    if (cmd === '/posttest') {
      const ch = parseInt(parts[1], 10)
      if (!STAGE_COUNTS[ch]) { printLine('usage: /posttest <1-4|final>', '#f87171'); return }
      const playSession = await getPlaySession(user.id)
      const postErr = await insertPerfectPosttest(user.id, ch, playSession)
      if (postErr) { printLine('error: ' + postErr, '#f87171'); return }
      printLine(`done: chapter ${ch} post-test recorded`, '#4ade80')
      reloadSoon()
      return
    }

    if (cmd === '/debug') {
      const { data: profile, error: profErr } = await supabase.from('users_profile').select('pretest_done, play_session').eq('id', user.id).single()
      if (profErr) { printLine('error reading profile: ' + profErr.message, '#f87171'); return }
      printLine(`pretest_done=${profile.pretest_done}  play_session=${profile.play_session}`)
      const progress = await window.data.getUserProgress(user.id)
      const results = await window.data.getTestResults(user.id)
      for (const ch of CHAPTERS) {
        const done = progress.filter(p => p.chapter_id === ch && p.completed).length
        const total = STAGE_COUNTS[ch]
        const post = results.find(r => r.test_type === 'post' && r.chapter_id === ch)
        const postThisSession = results.find(r => r.test_type === 'post' && r.chapter_id === ch && (r.play_session || 1) === (profile.play_session || 1))
        printLine(`chapter ${ch}: stages ${done}/${total} | post-test any-session: ${post ? `${post.score}/${post.total} (session ${post.play_session})` : 'none'} | post-test this-session: ${postThisSession ? 'yes' : 'NO'}`)
      }
      for (const ch of [2, 3, 4]) {
        const access = await window.data.checkChapterAccess(user.id, ch)
        printLine(`checkChapterAccess(${ch}) = ` + JSON.stringify(access), access.allowed ? '#4ade80' : '#f87171')
      }
      return
    }

    if (cmd === '/reset') {
      const result = await window.data.resetProgress(user.id)
      printLine(result?.success ? `done: new play session ${result.newSession}` : 'error: reset failed', result?.success ? '#4ade80' : '#f87171')
      if (result?.success) reloadSoon()
      return
    }

    printLine('unknown command — type /help', '#f87171')
  } catch (err) {
    printLine('error: ' + (err?.message || err), '#f87171')
  }
}

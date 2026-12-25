// ══════════════════════════════════════════════════════════════════
//  มินิเกมการเรียนรู้ (ซ้อนในเกมหลัก) — match / sort / order / memory
//  ทุกเกม: คลิก/แตะ หรือกดตัวเลข 1–8 · ไม่มีแพ้ ผิดแล้วลองใหม่ได้
//  ผ่านแล้วได้ "ชิ้นส่วนรหัส" ของด่าน
// ══════════════════════════════════════════════════════════════════

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

// ไอคอน SVG (สไตล์ Lucide, stroke)
const I = {
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  sort: '<rect x="3" y="4" width="7" height="16" rx="2"/><rect x="14" y="4" width="7" height="16" rx="2"/>',
  list: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 21 2M16 7l3 3M18 5l2 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  arrowL: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
}
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`

const META = {
  match: { name: 'จับคู่คำ', icon: 'link', how: 'เลือกคำทางซ้าย แล้วเลือกความหมายทางขวาที่ตรงกัน', keys: 'กด 1–4 เลือกคำ แล้วกด 1–4 เลือกความหมาย' },
  sort: { name: 'คัดแยก', icon: 'sort', how: 'อ่านการ์ดตรงกลาง แล้วเลือกว่าอยู่กลุ่มไหน', keys: 'กด 1 หรือ ← = กลุ่มซ้าย · 2 หรือ → = กลุ่มขวา' },
  order: { name: 'เรียงลำดับ', icon: 'list', how: 'แตะขั้นตอนตามลำดับที่ถูกต้อง จากแรกไปสุดท้าย', keys: 'กดตัวเลขหน้าขั้นตอนที่มาเป็นลำดับถัดไป' },
  memory: { name: 'การ์ดความจำ', icon: 'grid', how: 'เปิดการ์ดทีละ 2 ใบ หาคู่ คำ ↔ ความหมาย ให้ครบ', keys: 'กด 1–8 เพื่อเปิดการ์ด' },
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function flash(el, cls, ms = 420) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms) }

/**
 * เล่นมินิเกม 1 เกม
 * @param {object} spec  จาก stageMinigames()
 * @param {object} ctx   { index, total, npcName, npcColor, fragment, codeLength, revealed }
 * @returns {Promise<{mistakes:number}>}
 */
export function playMinigame(spec, ctx) {
  return new Promise(resolve => {
    const root = document.getElementById('mini')
    const meta = META[spec.type]
    let mistakes = 0, keyHandler = null

    root.innerHTML = `
      <div class="mini-card" role="dialog" aria-modal="true" aria-labelledby="mini-title">
        <header class="mini-head">
          <div class="mini-badge" style="--npc:${ctx.npcColor}">${icon(meta.icon)}</div>
          <div class="mini-titles">
            <div class="mini-kicker">มินิเกม ${ctx.index + 1}/${ctx.total} · ${esc(meta.name)} · จาก ${esc(ctx.npcName)}</div>
            <h3 id="mini-title">${esc(spec.title)}</h3>
            <p class="mini-how">${esc(meta.how)}</p>
          </div>
          <div class="mini-stats"><span id="mini-prog" class="mini-pill"></span><span id="mini-miss" class="mini-pill soft">พลาด 0</span></div>
        </header>
        <div class="mini-body" id="mini-body"></div>
        <footer class="mini-foot">
          <span class="mini-keys">${esc(meta.keys)}</span>
          <span id="mini-fb" class="mini-fb" role="status" aria-live="polite"></span>
        </footer>
      </div>`
    root.classList.remove('hidden')
    const body = root.querySelector('#mini-body')
    const prog = root.querySelector('#mini-prog')
    const miss = root.querySelector('#mini-miss')
    const fb = root.querySelector('#mini-fb')
    const say = (html, tone = '') => { fb.className = 'mini-fb ' + tone; fb.innerHTML = html }
    const oops = (msg = 'ยังไม่ใช่ ลองอีกครั้งนะ') => { mistakes++; miss.textContent = `พลาด ${mistakes}`; say(icon('x') + ' ' + msg, 'bad') }
    const nice = (msg = 'ถูกต้อง!') => say(icon('check') + ' ' + msg, 'ok')

    const onKey = e => {
      if (!keyHandler) return
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
      if (d) { e.preventDefault(); keyHandler({ digit: parseInt(d[1], 10) }) }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); keyHandler({ side: 0 }) }
      else if (e.code === 'ArrowRight') { e.preventDefault(); keyHandler({ side: 1 }) }
      else if (e.code === 'KeyE') { e.preventDefault(); keyHandler({ act: true }) }
    }
    addEventListener('keydown', onKey)

    const done = () => {
      keyHandler = null
      if (!reduceMotion()) navigator.vibrate?.(18)
      reward()
    }

    // ── หน้าได้รับรหัส ──
    function reward() {
      const slots = []
      for (let i = 0; i < ctx.codeLength; i++) {
        const ch = ctx.revealed[i]
        const isNew = i >= ctx.fragStart && i < ctx.fragStart + ctx.fragment.length
        slots.push(`<span class="slot ${ch ? 'on' : ''} ${isNew ? 'new' : ''}">${ch ? esc(ch) : ''}</span>`)
      }
      const grade = mistakes === 0 ? 'ไม่พลาดเลย ยอดเยี่ยม!' : mistakes <= 2 ? 'ทำได้ดีมาก' : 'ผ่านแล้ว ลองทบทวนอีกครั้งนะ'
      body.innerHTML = `
        <div class="mini-reward">
          <div class="mini-badge big">${icon('key')}</div>
          <h4>ปลดล็อกรหัสชิ้นที่ ${ctx.index + 1} แล้ว</h4>
          <p>${esc(grade)} · พลาด ${mistakes} ครั้ง</p>
          <div class="code-slots" aria-label="รหัสที่ได้ ${esc(ctx.revealed.join(''))}">${slots.join('')}</div>
          <button class="btn" id="mini-ok">รับรหัส (E)</button>
        </div>`
      root.querySelector('.mini-keys').textContent = 'กด E เพื่อกลับไปสำรวจเมือง'
      say('')
      prog.textContent = 'สำเร็จ'
      const ok = root.querySelector('#mini-ok')
      ok.focus()
      const close = () => {
        removeEventListener('keydown', onKey)
        root.classList.add('hidden'); root.innerHTML = ''
        resolve({ mistakes })
      }
      ok.onclick = close
      keyHandler = k => { if (k.act) close() }
    }

    // ── 1) จับคู่คำ ──
    if (spec.type === 'match') {
      const terms = spec.pairs.map((p, i) => ({ id: i, text: p[0] }))
      const defs = shuffle(spec.pairs.map((p, i) => ({ id: i, text: p[1] })))
      let selL = null, selR = null, matched = 0
      body.innerHTML = `
        <div class="mt-grid">
          <div class="mt-col" aria-label="คำศัพท์">${terms.map((t, i) => `<button class="mt-item term" data-side="L" data-i="${i}" data-id="${t.id}"><span class="k">${i + 1}</span><span>${esc(t.text)}</span></button>`).join('')}</div>
          <div class="mt-col" aria-label="ความหมาย">${defs.map((d, i) => `<button class="mt-item def" data-side="R" data-i="${i}" data-id="${d.id}"><span class="k">${i + 1}</span><span>${esc(d.text)}</span></button>`).join('')}</div>
        </div>`
      const items = side => [...body.querySelectorAll(`.mt-item[data-side="${side}"]`)]
      const upd = () => { prog.textContent = `${matched}/${terms.length}` }
      upd()
      const choose = btn => {
        if (!btn || btn.disabled) return
        const side = btn.dataset.side
        items(side).forEach(b => b.classList.remove('sel'))
        btn.classList.add('sel')
        if (side === 'L') selL = btn; else selR = btn
        if (selL && selR) {
          const a = selL, b = selR
          selL = selR = null
          if (a.dataset.id === b.dataset.id) {
            for (const x of [a, b]) { x.classList.remove('sel'); x.classList.add('done'); x.disabled = true; x.querySelector('.k').innerHTML = icon('check') }
            matched++; upd(); nice(`ถูกต้อง! ${esc(a.textContent.trim().replace(/^\d/, ''))}`)
            if (matched === terms.length) setTimeout(done, 450)
          } else {
            for (const x of [a, b]) { x.classList.remove('sel'); flash(x, 'wrong') }
            oops()
          }
        }
      }
      body.addEventListener('click', e => choose(e.target.closest('.mt-item')))
      keyHandler = ({ digit }) => {
        if (!digit) return
        const side = selL ? 'R' : 'L'
        choose(items(side).find(b => +b.dataset.i === digit - 1))
      }
    }

    // ── 2) คัดแยก ──
    if (spec.type === 'sort') {
      let i = 0
      const counts = [0, 0]
      body.innerHTML = `
        <div class="st-wrap">
          <button class="st-bin" data-b="0"><span class="k">1</span>${icon('arrowL')}<b>${esc(spec.bins[0])}</b><small id="st-c0">0</small></button>
          <div class="st-card" id="st-card" aria-live="polite"></div>
          <button class="st-bin" data-b="1"><span class="k">2</span><b>${esc(spec.bins[1])}</b>${icon('arrowR')}<small id="st-c1">0</small></button>
        </div>`
      const card = body.querySelector('#st-card')
      const show = () => { prog.textContent = `${i}/${spec.items.length}`; card.innerHTML = `<span class="st-n">${i + 1}/${spec.items.length}</span>${esc(spec.items[i][0])}` }
      show()
      const pick = b => {
        if (i >= spec.items.length) return
        if (spec.items[i][1] === b) {
          counts[b]++; body.querySelector('#st-c' + b).textContent = counts[b]
          flash(body.querySelector(`.st-bin[data-b="${b}"]`), 'hit', 300)
          nice(`ถูกต้อง! อยู่กลุ่ม "${esc(spec.bins[b])}"`)
          i++
          if (i === spec.items.length) { prog.textContent = `${i}/${i}`; card.innerHTML = icon('check', 'big-check'); setTimeout(done, 450) }
          else { flash(card, 'next', 260); show() }
        } else { flash(card, 'wrong'); oops('ยังไม่ใช่ ลองคิดอีกครั้ง ข้อนี้อยู่อีกกลุ่มหนึ่ง') }
      }
      body.querySelectorAll('.st-bin').forEach(btn => btn.onclick = () => pick(+btn.dataset.b))
      keyHandler = ({ digit, side }) => { if (side !== undefined) pick(side); else if (digit === 1 || digit === 2) pick(digit - 1) }
    }

    // ── 3) เรียงลำดับ ──
    if (spec.type === 'order') {
      let next = 0
      const pool = shuffle(spec.steps.map((t, i) => ({ t, i })))
      body.innerHTML = `
        <ol class="od-done" id="od-done" aria-label="ลำดับที่เรียงแล้ว">${spec.steps.map((_, k) => `<li class="od-slot"><span class="k">${k + 1}</span><span class="od-txt">ขั้นตอนที่ ${k + 1}</span></li>`).join('')}</ol>
        <div class="od-pool" id="od-pool"></div>`
      const poolEl = body.querySelector('#od-pool')
      const render = () => {
        prog.textContent = `${next}/${spec.steps.length}`
        const left = pool.filter(p => p.i >= next)
        poolEl.innerHTML = left.map((p, k) => `<button class="od-item" data-i="${p.i}"><span class="k">${k + 1}</span>${esc(p.t)}</button>`).join('')
      }
      render()
      const pick = btn => {
        if (!btn) return
        if (spec.steps[+btn.dataset.i] === spec.steps[next]) {
          const slot = body.querySelectorAll('.od-slot')[next]
          slot.classList.add('on'); slot.querySelector('.od-txt').textContent = spec.steps[next]
          slot.querySelector('.k').innerHTML = icon('check')
          next++; nice(`ถูกต้อง! ขั้นตอนที่ ${next}`)
          render()
          if (next === spec.steps.length) setTimeout(done, 500)
        } else { flash(btn, 'wrong'); oops('ยังไม่ใช่ขั้นตอนนี้ ลองคิดว่าอะไรเกิดก่อน') }
      }
      poolEl.addEventListener('click', e => pick(e.target.closest('.od-item')))
      keyHandler = ({ digit }) => { if (digit) pick(poolEl.querySelectorAll('.od-item')[digit - 1]) }
    }

    // ── 4) การ์ดความจำ ──
    if (spec.type === 'memory') {
      const cards = shuffle(spec.pairs.flatMap((p, id) => [{ id, text: p[0], kind: 'คำ' }, { id, text: p[1], kind: 'ความหมาย' }]))
      let open = [], found = 0, lock = false
      body.innerHTML = `<div class="mm-grid">${cards.map((c, k) => `
        <button class="mm-card" data-k="${k}" aria-label="การ์ดใบที่ ${k + 1}">
          <span class="mm-back"><span class="k">${k + 1}</span>${icon('help')}</span>
          <span class="mm-face ${c.kind === 'คำ' ? 'term' : 'def'}"><small>${c.kind}</small>${esc(c.text)}</span>
        </button>`).join('')}</div>`
      const els = [...body.querySelectorAll('.mm-card')]
      prog.textContent = `0/${spec.pairs.length}`
      const flip = el => {
        if (!el || lock || el.classList.contains('up')) return
        el.classList.add('up'); el.setAttribute('aria-label', cards[+el.dataset.k].text)
        open.push(el)
        if (open.length === 2) {
          const [a, b] = open; open = []
          if (cards[+a.dataset.k].id === cards[+b.dataset.k].id) {
            a.classList.add('done'); b.classList.add('done'); a.disabled = b.disabled = true
            found++; prog.textContent = `${found}/${spec.pairs.length}`
            nice('เจอคู่แล้ว!')
            if (found === spec.pairs.length) setTimeout(done, 600)
          } else {
            lock = true; oops('ไม่ใช่คู่กัน จำตำแหน่งไว้นะ')
            setTimeout(() => { for (const x of [a, b]) { x.classList.remove('up'); x.setAttribute('aria-label', `การ์ดใบที่ ${+x.dataset.k + 1}`) } lock = false }, reduceMotion() ? 700 : 950)
          }
        }
      }
      body.addEventListener('click', e => flip(e.target.closest('.mm-card')))
      keyHandler = ({ digit }) => { if (digit) flip(els[digit - 1]) }
    }

    // โฟกัสปุ่มแรกเพื่อให้ใช้ Tab/Enter ได้ทันที
    setTimeout(() => body.querySelector('button')?.focus({ preventScroll: true }), 30)
  })
}

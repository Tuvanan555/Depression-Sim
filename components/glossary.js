import { supabase } from '../lib/supabase.js'

// สำรองไว้ใช้เมื่อยังไม่ได้รัน migration (ตาราง glossary ยังไม่มี) — เนื้อหาตรงกับ seed ใน SQL
const FALLBACK = [
  { term: 'CBT', term_th: 'จิตบำบัดแนวคิด-พฤติกรรม', definition: 'Cognitive Behavioral Therapy — การบำบัดที่ช่วยให้ตระหนักและปรับความคิดบิดเบือน แล้วเปลี่ยนพฤติกรรมที่ทำให้อาการแย่ลง', category: 'การรักษา' },
  { term: 'Anhedonia', term_th: 'ภาวะสิ้นยินดี', definition: 'การสูญเสียความสามารถในการรู้สึกสุขหรือเพลิดเพลินกับสิ่งที่เคยชอบ เป็นอาการแกนหลักของโรคซึมเศร้า', category: 'อาการ' },
  { term: 'SSRIs', term_th: 'ยากลุ่มยับยั้งการดูดซึมกลับเซโรโทนิน', definition: 'ยาต้านซึมเศร้ากลุ่มที่นิยมใช้ ต้องกินต่อเนื่อง 2-4 สัปดาห์จึงเห็นผล และห้ามหยุดยาเองโดยไม่ปรึกษาแพทย์', category: 'การรักษา' },
  { term: 'Panic Attack', term_th: 'อาการแพนิก', definition: 'ภาวะที่ร่างกายตื่นตระหนกอย่างรุนแรงเฉียบพลัน เช่น ใจสั่น หายใจไม่ทัน มักหายเองภายในไม่กี่นาที', category: 'อาการ' },
  { term: 'Serotonin', term_th: 'เซโรโทนิน', definition: 'สารสื่อประสาทที่เกี่ยวข้องกับอารมณ์ การนอน และความอยากอาหาร', category: 'ชีวภาพ' },
  { term: 'Rumination', term_th: 'การคิดวนเวียน', definition: 'การคิดซ้ำๆ วนอยู่กับความเศร้าหรือปัญหาเดิมโดยไม่นำไปสู่ทางออก', category: 'จิตวิทยา' },
]

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

let cache = null
async function loadTerms() {
  if (cache) return cache
  try {
    const { data, error } = await supabase.from('glossary').select('term, term_th, definition, category').order('term')
    if (error) throw error
    cache = data?.length ? data : FALLBACK
  } catch (e) {
    console.warn('[glossary] using fallback list:', e?.message || e)
    cache = FALLBACK
  }
  return cache
}

// <glossary-modal> — เปิดด้วย window.openGlossary(term?) หรือกดปุ่มใดๆ ที่มี [data-open-glossary]
class GlossaryModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="gl-backdrop" hidden>
        <div class="gl-modal glass-card" role="dialog" aria-modal="true" aria-label="สารานุกรมคำศัพท์สุขภาพจิต">
          <div class="gl-head">
            <h3>${svgIcon('book-open')} สารานุกรมคำศัพท์</h3>
            <button class="gl-close" aria-label="ปิด">${svgIcon('x')}</button>
          </div>
          <input class="gl-search form-input" type="search" placeholder="ค้นหา เช่น CBT, Anhedonia, SSRIs…" autocomplete="off">
          <div class="gl-list" role="list"></div>
        </div>
      </div>`
    this.backdrop = this.querySelector('.gl-backdrop')
    this.search = this.querySelector('.gl-search')
    this.list = this.querySelector('.gl-list')

    this.querySelector('.gl-close').addEventListener('click', () => this.close())
    this.backdrop.addEventListener('click', e => { if (e.target === this.backdrop) this.close() })
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.close() })
    this.search.addEventListener('input', () => this.renderList())
    this.list.addEventListener('click', e => {
      const item = e.target.closest('.gl-item')
      if (item) item.classList.toggle('open')
    })
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-open-glossary]')
      if (btn) { e.preventDefault(); this.open(btn.dataset.openGlossary || '') }
    })
    window.openGlossary = term => this.open(term)
  }

  async open(term = '') {
    this.terms = await loadTerms()
    this.search.value = term
    this.backdrop.hidden = false
    document.body.style.overflow = 'hidden'
    this.renderList(Boolean(term))
    this.search.focus()
  }

  close() {
    if (this.backdrop.hidden) return
    this.backdrop.hidden = true
    document.body.style.overflow = ''
  }

  renderList(expandFirst = false) {
    const q = this.search.value.trim().toLowerCase()
    const rows = (this.terms || []).filter(t =>
      !q || [t.term, t.term_th, t.definition, t.category].some(v => (v || '').toLowerCase().includes(q)))
    this.list.innerHTML = rows.length ? rows.map((t, i) => `
      <div class="gl-item ${expandFirst && i === 0 ? 'open' : ''}" role="listitem">
        <button class="gl-term" type="button">
          <span><strong>${esc(t.term)}</strong>${t.term_th ? ` <span class="gl-th">· ${esc(t.term_th)}</span>` : ''}</span>
          ${t.category ? `<span class="gl-cat">${esc(t.category)}</span>` : ''}
        </button>
        <div class="gl-def">${esc(t.definition)}</div>
      </div>`).join('') : '<p class="gl-empty">ไม่พบคำศัพท์ที่ค้นหา</p>'
  }
}

customElements.define('glossary-modal', GlossaryModal)

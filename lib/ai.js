// lib/ai.js
// ─────────────────────────────────────────────────────────────────
//  ตัวเรียก AI กลาง (Groq) — ใช้ร่วมกันระหว่าง MindBot, เกมเมืองหมอกเทา และเกมประเมินตัวเอง
//  ไม่พึ่ง Supabase client เพื่อให้ใช้ได้ทั้งในหน้าเว็บและใน iframe ของเกม
//
//  ⚠️ คีย์ที่อยู่ในไฟล์นี้จะมองเห็นได้จากเบราว์เซอร์ของทุกคนที่เปิดเว็บ
//     ทางที่ปลอดภัยกว่า: ตั้ง Supabase Secret แล้ว deploy Edge Function "mindbot"
//       supabase secrets set GROQ_API_KEY=<คีย์>
//       supabase functions deploy mindbot
//     เมื่อ deploy แล้ว ระบบจะเรียกผ่าน Edge Function ก่อนเสมอ แล้วจึงลบคีย์ออกจากไฟล์นี้ได้
// ─────────────────────────────────────────────────────────────────

// คีย์อ่านจาก lib/ai-key.local.js (ไม่ขึ้น GitHub) — ถ้าไม่มีไฟล์ จะใช้ได้เฉพาะ Edge Function
let _groqKey = ''
try { _groqKey = (await import('./ai-key.local.js')).GROQ_API_KEY || '' } catch { /* ไม่มีไฟล์คีย์ */ }
export const GROQ_API_KEY = _groqKey
export const AI_MODEL = 'openai/gpt-oss-120b'
const EDGE_URL = 'https://ddavkrmebvyqytxgzcjj.supabase.co/functions/v1/mindbot'
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkYXZrcm1lYnZ5cXl0eGd6Y2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2ODkwMjMsImV4cCI6MjA5NzI2NTAyM30.rubOBBQT-9XvKhWoutVG-3ctR-zaoO0J34y6tpcyQaY'
let edgeDown = false // จำไว้ว่า Edge Function ยังไม่ได้ deploy จะได้ไม่เรียกซ้ำทุกครั้ง

// ข้อความที่บ่งชี้ความเสี่ยงทำร้ายตนเอง → แสดงสายด่วน 1323 ทันทีโดยไม่รอ AI
const RISK = /(ฆ่าตัวตาย|อยากตาย|ไม่อยากมีชีวิต|ไม่อยากอยู่ต่อ|ไม่อยากตื่น|ทำร้ายตัวเอง|กรีดแขน|จบชีวิต|ปลิดชีวิต|หายไปจากโลก|ตายไปคงดี|suicide|kill myself|end my life|self[- ]?harm|want to die)/i
export const isRiskText = t => RISK.test(t || '')

async function callEdge(messages, opts) {
  if (edgeDown) throw new Error('edge-off')
  let r
  try {
    r = await fetch(EDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${ANON}` },
      body: JSON.stringify({ mode: 'raw', messages, max_tokens: opts.max_tokens, temperature: opts.temperature, json: !!opts.json }),
    })
  } catch (e) { edgeDown = true; throw e } // ยังไม่ deploy → CORS/404
  if (r.status === 404) { edgeDown = true; throw new Error('edge-404') }
  const d = await r.json().catch(() => ({}))
  if (!r.ok || !d.reply) { if (r.status >= 400 && r.status < 500) edgeDown = true; throw new Error(d.error || 'edge-fail') }
  return d.reply
}

async function callDirect(messages, opts) {
  if (!GROQ_API_KEY) throw new Error('AI ยังไม่พร้อมใช้งาน (ไม่มี GROQ_API_KEY และ Edge Function ยังไม่ได้ deploy)')
  const body = {
    model: AI_MODEL, messages,
    max_tokens: opts.max_tokens, temperature: opts.temperature, reasoning_effort: 'low',
  }
  if (opts.json) body.response_format = { type: 'json_object' }
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const d = await r.json().catch(() => ({}))
    if (r.status === 429 && attempt === 0) { await new Promise(res => setTimeout(res, 1500)); continue }
    if (!r.ok) throw new Error(d.error?.message || 'AI ไม่ตอบสนอง')
    const c = d.choices?.[0]?.message?.content
    if (!c) throw new Error('ไม่ได้รับคำตอบจาก AI')
    return c.trim()
  }
}

/** เรียก AI: ลอง Edge Function ก่อน (ปลอดภัยกว่า) แล้วค่อยเรียก Groq ตรง */
export async function aiChat(messages, opts = {}) {
  const o = { max_tokens: 900, temperature: 0.6, ...opts }
  try { return await callEdge(messages, o) } catch { /* ยังไม่ deploy → ใช้ทางตรง */ }
  return callDirect(messages, o)
}

/** เรียก AI แล้วแปลงผลเป็น JSON (ทนต่อข้อความที่หลุดรูปแบบ) */
export async function aiJSON(messages, opts = {}) {
  let raw
  try { raw = await aiChat(messages, { ...opts, json: true }) }
  catch (e) { raw = await aiChat(messages, { ...opts, json: false }) } // โหมด JSON ล้ม → ขอแบบข้อความแล้วแกะเอง
  try { return JSON.parse(raw) } catch {}
  const m = raw.match(/\{[\s\S]*\}/)
  if (m) { try { return JSON.parse(m[0]) } catch {} }
  throw new Error('AI ตอบกลับไม่อยู่ในรูปแบบที่อ่านได้')
}

// ── หลักการร่วมของทุกการวิเคราะห์ ─────────────────────────────────
const ETHICS = `หลักที่ต้องยึดเสมอ:
- คุณไม่ใช่แพทย์ ห้ามวินิจฉัยโรค ห้ามติดป้ายผู้ใช้ว่า "เป็นโรคซึมเศร้า" ใช้คำว่า "แนวโน้ม" "สัญญาณ" "สิ่งที่สะท้อนออกมา"
- อบอุ่น ไม่ตัดสิน ไม่สั่งสอน ไม่บอกให้ "สู้ๆ" หรือ "คิดบวก" แบบผิวเผิน
- ถ้าพบสัญญาณคิดทำร้ายตนเอง ให้บอกอย่างอ่อนโยนแต่ชัดเจนว่าควรคุยกับคนที่ไว้ใจหรือโทร 1323 (สายด่วนสุขภาพจิต ฟรี 24 ชม.) ทันที
- ถ้าคำตอบสั้น ว่างเปล่า หรือเล่นๆ ให้วิเคราะห์เท่าที่มี และบอกตรงๆ ว่าข้อมูลน้อย อย่าแต่งเติม
- ใช้ภาษาไทยที่เป็นธรรมชาติ อ่านง่าย`

// ── เกม: NPC ตอบกลับคำตอบที่ผู้เล่นพิมพ์ ─────────────────────────
export async function npcReflect({ npcName, npcRole, question, answer }) {
  return aiChat([
    { role: 'system', content: `คุณคือ "${npcName}" (${npcRole}) ตัวละครในเกมการเรียนรู้เรื่องโรคซึมเศร้า ผู้เล่นเพิ่งตอบคำถามสะท้อนความคิด
ตอบกลับ 2-3 ประโยคในบทบาทตัวละคร: สะท้อนสิ่งที่ผู้เล่นพูดด้วยความเข้าใจ ชวนมองอีกมุมอย่างนุ่มนวล ไม่ถามคำถามต่อ ไม่ใช้อิโมจิ
${ETHICS}` },
    { role: 'user', content: `คำถาม: ${question}\nคำตอบของผู้เล่น: ${answer}` },
  ], { max_tokens: 400, temperature: 0.7 })
}

// ── เกม: สรุปตอนจบด่าน ─────────────────────────────────────────
export async function analyzeGameSession({ chapter, stage, district, entries }) {
  const list = entries.map((e, i) => `${i + 1}) [${e.npc}] ถาม: ${e.question}\n   ผู้เล่นตอบ: ${e.answer || '(ข้าม)'}`).join('\n')
  return aiJSON([
    { role: 'system', content: `คุณคือนักจิตวิทยาเชิงปรัชญาที่อ่าน "สิ่งที่แฝงอยู่" ในคำตอบปลายเปิดของผู้เล่นเกมการเรียนรู้เรื่องโรคซึมเศร้า
วิเคราะห์มุมมองชีวิต ความหมาย คุณค่าในตนเอง ความสัมพันธ์ ความหวัง และการรับมือ ที่ซ่อนอยู่ใต้ถ้อยคำ
แล้วประเมิน "แนวโน้มความเศร้า" อย่างระมัดระวัง โดยเทียบกับมิติของแบบประเมิน 9Q (อารมณ์เศร้า, ความเบื่อหน่าย/หมดความสนใจ, มองตนเองไร้ค่า, ความเหนื่อยล้า, ความสิ้นหวัง)
${ETHICS}
ตอบเป็น JSON เท่านั้น รูปแบบ:
{"summary":"สรุปภาพรวม 2-3 ประโยค","philosophy":"บทวิเคราะห์เชิงปรัชญาถึงมุมมองชีวิตที่แฝงอยู่ 3-4 ประโยค","themes":[{"name":"ชื่อประเด็นสั้นๆ","insight":"คำอธิบาย 1-2 ประโยค"}],"tendency":"ปานกลาง","tendency_score":45,"dimensions":{"อารมณ์เศร้า":1,"ความเบื่อหน่าย":1,"มองตนเองไร้ค่า":2,"ความเหนื่อยล้า":1,"ความสิ้นหวัง":0},"strengths":["จุดแข็งทางใจที่เห็น"],"suggestion":"ข้อแนะนำอ่อนโยน 1-2 ประโยค","risk":false}
ค่าที่ใช้ได้: tendency = "ต่ำ" | "ปานกลาง" | "สูง" | "ข้อมูลไม่พอ", tendency_score = จำนวนเต็ม 0-100, dimensions แต่ละค่า = จำนวนเต็ม 0-3, risk = true เมื่อพบสัญญาณทำร้ายตนเอง (ตัวเลขในตัวอย่างเป็นเพียงรูปแบบ ให้ประเมินจริง)` },
    { role: 'user', content: `${chapter} · ด่านที่ ${stage} (${district})\nคำตอบของผู้เล่น:\n${list}` },
  ], { max_tokens: 1400, temperature: 0.5 })
}

// ── เกมประเมินตัวเอง (2Q / 9Q / 8Q) ────────────────────────────
export async function analyzeSelfCheck({ results, notes }) {
  const r = results.map(x => `${x.test}: คะแนน ${x.score} → ${x.level}`).join('\n')
  const n = notes.map(x => `- (${x.test} ข้อ ${x.no}: ${x.item}) ระดับที่เลือก "${x.choice}" · ความในใจ: ${x.text}`).join('\n')
  return aiJSON([
    { role: 'system', content: `คุณคือนักจิตวิทยาที่ช่วยผู้ใช้ "ทำความเข้าใจตัวเอง" หลังทำแบบคัดกรองมาตรฐานของกรมสุขภาพจิต (2Q, 9Q, 8Q)
คะแนนมาตรฐานคำนวณมาแล้ว ห้ามเปลี่ยนผลระดับคะแนน หน้าที่ของคุณคืออ่าน "ความในใจ" ที่ผู้ใช้พิมพ์ประกอบ แล้ววิเคราะห์เชิงลึก:
สิ่งที่แฝงอยู่ใต้ถ้อยคำ มุมมองต่อตนเอง/ชีวิต/อนาคต (Cognitive triad) ความหมายและคุณค่า ความสัมพันธ์ แหล่งพลังใจ
${ETHICS}
ตอบเป็น JSON เท่านั้น รูปแบบ:
{"summary":"สรุปภาพรวมอย่างอ่อนโยน 2-3 ประโยค","hidden":"สิ่งที่แฝงอยู่ในความในใจ 3-4 ประโยค","triad":{"ตนเอง":"มุมมองต่อตนเอง 1 ประโยค","โลก":"มุมมองต่อโลก/คนรอบข้าง 1 ประโยค","อนาคต":"มุมมองต่ออนาคต 1 ประโยค"},"themes":[{"name":"ประเด็น","insight":"คำอธิบายสั้น"}],"strengths":["แหล่งพลังใจที่เห็น"],"next_steps":["สิ่งเล็กๆ ที่ทำได้ในสัปดาห์นี้"],"agree_with_score":true,"note_on_score":"ความสอดคล้องระหว่างคะแนนกับความในใจ 1 ประโยค","risk":false}
risk = true เมื่อพบสัญญาณทำร้ายตนเองในความในใจ` },
    { role: 'user', content: `ผลคะแนนมาตรฐาน:\n${r}\n\nความในใจที่ผู้ใช้พิมพ์:\n${n || '(ผู้ใช้ไม่ได้พิมพ์ความในใจ)'}` },
  ], { max_tokens: 1600, temperature: 0.5 })
}

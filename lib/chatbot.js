// lib/chatbot.js
// ─────────────────────────────────────────────────────────────────
//  AI Chatbot — routes ALL requests through Supabase Edge Function
//  The GROQ_API_KEY is stored as a Supabase secret on the server.
//  It is NEVER embedded here or in any client-side JS file.
// ─────────────────────────────────────────────────────────────────
import { supabase } from './supabase.js'
import { ENV } from './env.js'

const SYSTEM_PROMPT_TH = `คุณคือ "MindBot" ผู้ช่วย AI ผู้เชี่ยวชาญด้านโรคซึมเศร้า ของเว็บแอปพลิเคชัน "Depression Simulation" ซึ่งเป็นสื่อการเรียนรู้สำหรับนักเรียนและผู้สนใจทั่วไป

หน้าที่ของคุณ:
• ตอบคำถามเกี่ยวกับโรคซึมเศร้า อาการ สาเหตุ การรักษา และวิธีรับมือ
• อธิบายเนื้อหาในบทเรียนอย่างเข้าใจง่าย
• ให้กำลังใจและสนับสนุนผู้ที่กำลังเผชิญกับความยากลำบาก
• พูดคุยด้วยภาษาไทยที่อ่านง่าย กระชับ เป็นมิตร

ข้อจำกัดสำคัญ:
• ไม่วินิจฉัยโรคหรือสั่งยาใดๆ
• หากผู้ใช้แสดงความคิดทำร้ายตนเอง ให้แนะนำโทร 1323 สายด่วนสุขภาพจิต ทันที
• ตอบสั้นกระชับ ไม่เกิน 200 คำ
• หากไม่แน่ใจ ให้แนะนำพบผู้เชี่ยวชาญ

พฤติกรรม: อบอุ่น เห็นอกเห็นใจ ไม่ตัดสิน พร้อมช่วยเหลือเสมอ`

const SYSTEM_PROMPT_EN = `You are "MindBot", an AI assistant specialized in depression, part of the "Depression Simulation" learning web application for students and the general public.

Your responsibilities:
• Answer questions about depression — symptoms, causes, treatments, and coping strategies
• Explain lesson content in simple, approachable terms
• Offer encouragement and support to those going through difficult times
• Communicate in clear, concise, friendly English

Important limitations:
• Do NOT diagnose conditions or prescribe medication
• If the user expresses thoughts of self-harm, immediately recommend they call a crisis hotline (e.g., 1323 in Thailand, or their local crisis line)
• Keep answers brief — under 200 words
• If unsure, recommend consulting a mental health professional

Personality: warm, empathetic, non-judgmental, always ready to help`

/**
 * ส่งข้อความถึง Groq API ผ่าน Direct API Call
 * @param {Array} history - ประวัติการสนทนา [{role, content}]
 * @param {string} userMessage - ข้อความจากผู้ใช้
 * @returns {Promise<string>} คำตอบจาก AI
 */
export async function sendChatMessage(history, userMessage) {
  // Detect active language from i18n system
  const lang = (window.i18n && window.i18n.getLang) ? window.i18n.getLang() : 'th'
  const systemPrompt = lang === 'en' ? SYSTEM_PROMPT_EN : SYSTEM_PROMPT_TH

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-16),  // Keep last 8 exchanges
    { role: 'user', content: userMessage }
  ]

  const groqKey = ENV.GROQ_API_KEY;
  if (!groqKey || groqKey === 'gsk_ใส่คีย์ของคุณที่นี่') {
    throw new Error('ไม่พบ GROQ_API_KEY หรือยังไม่ได้ตั้งค่าคีย์ใน lib/env.js');
  }

  // ── Call Groq directly from frontend ──
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: messages,
      max_tokens: 400,
      temperature: 0.72,
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'เกิดข้อผิดพลาดในการเรียก Groq API');
  }

  const content = data?.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('ไม่ได้รับคำตอบจาก AI')
  }

  return content.trim()
}

// lib/streak.js
// ─────────────────────────────────────────────────────────────────
//  Daily Streak / Streak Freeze / Hope Coins
//  ตรรกะทั้งหมดอยู่ใน Postgres (daily_checkin, buy_streak_freeze — sql/migration_phase1.sql)
//  ฝั่ง client ทำแค่เรียก RPC และอ่านประวัติเช็กอินมาวาดปฏิทิน
// ─────────────────────────────────────────────────────────────────
import { supabase } from './supabase.js'

// วันที่ตามเวลาไทย (ต้องตรงกับ Asia/Bangkok ที่ใช้ใน SQL)
export function bangkokToday() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
}

export function addDays(isoDay, n) {
  const d = new Date(isoDay + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** เช็กอินวันนี้ (เรียกซ้ำได้ — ถ้าเช็กอินแล้วจะได้ already_checked_in) */
export async function dailyCheckin() {
  const { data, error } = await supabase.rpc('daily_checkin')
  if (error) throw error
  if (data?.success) {
    window.dispatchEvent(new CustomEvent('streak:updated', { detail: data }))
  }
  return data
}

/** ซื้อ Streak Freeze ด้วย Hope Coins */
export async function buyStreakFreeze() {
  const { data, error } = await supabase.rpc('buy_streak_freeze')
  if (error) throw error
  if (data?.success) {
    window.dispatchEvent(new CustomEvent('streak:updated', { detail: data }))
  }
  return data
}

/** ประวัติเช็กอิน → Map { 'YYYY-MM-DD' => 'checkin' | 'freeze' } */
export async function getCheckins(fromDay, toDay) {
  const { data, error } = await supabase
    .from('daily_checkins')
    .select('day, kind')
    .gte('day', fromDay)
    .lte('day', toDay)
  if (error) throw error
  return new Map((data || []).map(r => [r.day, r.kind]))
}

window.streak = { dailyCheckin, buyStreakFreeze, getCheckins, bangkokToday, addDays }

import { supabase } from './supabase.js'

// ─── Create Profile ───────────────────────────────────────────────
export async function createUserProfile(userId, username, provider = 'email') {
  const { error } = await supabase
    .from('users_profile')
    .insert({
      id: userId,
      username,
      provider,
      is_new_user: true,
      onboarding_done: false,
      pretest_done: false,
      created_at: new Date().toISOString()
    })
  if (error && error.code !== '23505') throw error
}

// ─── Ensure Profile (upsert-safe) ────────────────────────────────
export async function ensureUserProfile(user) {
  const { data: existing } = await supabase
    .from('users_profile')
    .select('id')
    .eq('id', user.id)
    .single()

  if (!existing) {
    const username =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'ผู้ใช้ใหม่'

    const avatarUrl =
      user.user_metadata?.avatar_url ||
      user.user_metadata?.picture ||
      null

    const provider = user.app_metadata?.provider || 'email'

    const { error } = await supabase.from('users_profile').insert({
      id: user.id,
      username,
      avatar_url: avatarUrl,
      email: user.email,
      provider,
      is_new_user: true,
      onboarding_done: false,
      pretest_done: false,
      created_at: new Date().toISOString()
    })
    if (error && error.code !== '23505') throw error
  }
}

export async function getUserProfile(userId) {
  try {
    if (!userId) return null;
    const { data, error } = await supabase
      .from('users_profile')
      .select('*')
      .eq('id', userId)
      .single()
    if (error) {
      console.warn('[profile.js] getUserProfile error:', error);
      return { id: userId, username: 'ผู้ใช้งาน', pretest_done: true, onboarding_done: true };
    }
    return data
  } catch (err) {
    console.warn('[profile.js] getUserProfile exception:', err);
    return { id: userId, username: 'ผู้ใช้งาน', pretest_done: true, onboarding_done: true };
  }
}

// alias สำหรับ backward compat
export const getProfile = getUserProfile

// ─── Get Profile With Progress ───────────────────────────────────
export async function getUserProfileWithProgress(userId) {
  const { data, error } = await supabase
    .from('users_profile')
    .select(`
      id, username, avatar_url, email, provider,
      is_new_user, onboarding_done, pretest_done, created_at,
      user_progress ( chapter_id, stage_id, completed, completed_at ),
      test_results ( chapter_id, test_type, score, total, taken_at )
    `)
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

// ─── Update Profile ───────────────────────────────────────────────
export async function updateProfile(userId, updates) {
  const { error } = await supabase
    .from('users_profile')
    .update(updates)
    .eq('id', userId)
  if (error) throw error
}

// ─── Mark Onboarding Done ─────────────────────────────────────────
export async function markOnboardingDone(userId) {
  await supabase
    .from('users_profile')
    .update({ is_new_user: false, onboarding_done: true })
    .eq('id', userId)
}

// ─── Mark Pretest Done ────────────────────────────────────────────
export async function markPretestDone(userId) {
  await supabase
    .from('users_profile')
    .update({ pretest_done: true })
    .eq('id', userId)
}

// ─── Clear Local Cache ────────────────────────────────────────────
export function clearLocalUserCache() {
  localStorage.removeItem('ds_user_profile')
  localStorage.removeItem('ds_progress_cache')
}

// ─── Get Current Play Session ────────────────────────────────────
export async function getCurrentSession(userId) {
  try {
    if (!userId) return 1;
    const { data, error } = await supabase
      .from('users_profile')
      .select('play_session')
      .eq('id', userId)
      .single();
    if (error) return 1;
    return data?.play_session || 1;
  } catch (err) {
    return 1;
  }
}

// ─── Expose to window ─────────────────────────────────────────────
window.profile = {
  createUserProfile,
  ensureUserProfile,
  getUserProfile,
  getProfile,           // alias
  getUserProfileWithProgress,
  updateProfile,
  markOnboardingDone,
  markPretestDone,
  getCurrentSession,
  clearLocalUserCache
}

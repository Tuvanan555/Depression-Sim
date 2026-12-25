import { supabase } from './supabase.js'
import { createUserProfile, ensureUserProfile, clearLocalUserCache } from './profile.js'

// ─── Email Sign Up ──────────────────────────────────────────────
export async function signUpWithEmail(email, password, username) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, avatar_url: null, provider: 'email' },
      emailRedirectTo: `${window.location.origin}/pages/auth/callback.html`
    }
  })
  if (error) throw error
  if (data.user) {
    await createUserProfile(data.user.id, username, 'email')
  }
  return data
}

// ─── Email Login ────────────────────────────────────────────────
export async function loginWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  await ensureUserProfile(data.user)
  return data
}

// ─── Google OAuth ───────────────────────────────────────────────
export async function loginWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/pages/auth/callback.html`,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account'
      },
      scopes: 'email profile'
    }
  })
  if (error) throw error
  return data
}

// ─── Logout ─────────────────────────────────────────────────────
export async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
  clearLocalUserCache()
  // Navigate to root — works for both file:// and http://
  const root = window.location.href.replace(/\/(pages|m)\/.*$/, '/').replace(/\/[^/]*\.html$/, '/')
  window.location.href = root + 'index.html'
}

// ─── Session / User ──────────────────────────────────────────────
export async function getCurrentSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) throw error
  return session
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

// ─── Password Reset ──────────────────────────────────────────────
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/pages/auth/reset-password.html`
  })
  if (error) throw error
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
}

// ─── Auth State Listener ─────────────────────────────────────────
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      await ensureUserProfile(session.user)
    }
    callback(event, session)
  })
}

window.auth = { signUp: signUpWithEmail, signIn: loginWithEmail, signInWithGoogle: loginWithGoogle, signOut: logout, getUser: getCurrentUser, getSession: getCurrentSession, resetPassword, updatePassword, onAuthStateChange };

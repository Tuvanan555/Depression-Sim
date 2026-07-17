import { supabase } from './supabase.js'

// ─── Route Guards ────────────────────────────────────────────────

function getBasePath() {
  const path = window.location.pathname
  // รองรับทั้ง file:// และ http://
  const parts = path.split('/')
  const depIdx = parts.findIndex(p =>
    p === 'Depression simulation' ||
    p === 'Depression%20simulation' ||
    decodeURIComponent(p) === 'Depression simulation'
  )
  if (depIdx !== -1) {
    return parts.slice(0, depIdx + 1).join('/') + '/'
  }
  return '/'
}

export async function requireAuth(redirectTo = null) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const base = getBasePath()
    window.location.href = redirectTo || (base + 'pages/login.html')
    return null
  }
  return session.user
}

export async function requireGuest(redirectTo = null) {
  const { data: { session } } = await supabase.auth.getSession()
  if (session) {
    const base = getBasePath()
    window.location.href = redirectTo || (base + 'pages/dashboard.html')
    return null
  }
  return true
}

// Wrappers ที่หน้าต่างๆ ใช้ผ่าน window.guard
export async function setupProtectedRoute(redirectTo = null) {
  return requireAuth(redirectTo)
}

export async function setupPublicRoute(redirectTo = null) {
  return requireGuest(redirectTo)
}

// ─── Expose to window ─────────────────────────────────────────────
window.guard = {
  requireAuth,
  requireGuest,
  setupProtectedRoute,
  setupPublicRoute
}

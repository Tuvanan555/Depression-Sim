import { supabase } from './supabase.js'

// ─── Route Guards ────────────────────────────────────────────────

function getBasePath() {
  try {
    const href = window.location.href;
    const path = window.location.pathname;

    if (path.includes('/m/')) {
      return href.substring(0, href.indexOf('/m/')) + '/';
    }
    if (path.includes('/pages/')) {
      return href.substring(0, href.indexOf('/pages/')) + '/';
    }
    if (path.includes('/stages/')) {
      return href.substring(0, href.indexOf('/stages/')) + '/';
    }

    const lastSlash = href.lastIndexOf('/');
    if (lastSlash !== -1) {
      return href.substring(0, lastSlash + 1);
    }
  } catch (e) { /* ignore */ }
  return './';
}

export async function requireAuth(redirectTo = null) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const base = getBasePath()
    window.location.href = redirectTo || (base + 'pages/login.html')
    return null
  }

  // Check if user is banned
  try {
    const { data: profile } = await supabase
      .from('users_profile')
      .select('is_banned')
      .eq('id', session.user.id)
      .single();

    if (profile?.is_banned) {
      alert('บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
      await supabase.auth.signOut();
      const base = getBasePath();
      window.location.href = base + 'pages/login.html';
      return null;
    }
  } catch (e) {
    /* continue if error checking ban status */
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

// Helper — สร้าง href สัมพัทธ์ที่ทำงานได้ทั้ง file:// และ http://
function pageHref(filename) {
  const loc = window.location.href
  if (loc.includes('/pages/')) return `./${filename}`
  return `./pages/${filename}`
}

class AppSidebar extends HTMLElement {
  connectedCallback() {
    this.render()
    this.setupOverlay()
    this.loadProfile()
  }

  render() {
    const p  = window.location.pathname
    const ia = (key) => p.includes(key) ? 'active' : ''

    this.innerHTML = `
      <aside class="sidebar">
        <a href="${pageHref('dashboard.html')}" class="sidebar-logo" style="text-decoration:none;">
          <div class="sidebar-logo-icon"><img src="../assets/LOGO(กอด)2.png" width="80px" alt=""></div>
          <div>
            <div class="sidebar-logo-text">Depression Sim</div>
            <div class="sidebar-logo-sub">สื่อการเรียนรู้โรคซึมเศร้า</div>
          </div>
        </a>

        <nav class="sidebar-nav">
          <div class="nav-section-label">เมนูหลัก</div>
          <a href="${pageHref('dashboard.html')}" class="nav-item ${ia('dashboard')}">
            <span class="nav-item-icon">🏠</span> <span>หน้าหลัก</span>
          </a>
          <a href="${pageHref('map.html')}" class="nav-item ${ia('map')}">
            <span class="nav-item-icon">🗺️</span> <span>แผนที่ด่าน</span>
          </a>
          <a href="${pageHref('progress.html')}" class="nav-item ${ia('progress')}">
            <span class="nav-item-icon">📈</span> <span>ความคืบหน้า</span>
          </a>

          <div class="nav-section-label">การประเมิน</div>
          <a href="${pageHref('assessment.html')}" class="nav-item ${ia('assessment')}">
            <span class="nav-item-icon">📝</span> <span>แบบประเมินสุขภาพจิต</span>
          </a>
        </nav>

        <div class="sidebar-user">
          <div class="user-avatar" id="sidebar-avatar">?</div>
          <div class="user-info">
            <div class="user-name" id="sidebar-name">กำลังโหลด...</div>
            <div class="user-role">ผู้เรียน</div>
          </div>
        </div>
      </aside>
      <div class="sidebar-overlay" id="sidebar-overlay"></div>
    `
  }

  setupOverlay() {
    const overlay = this.querySelector('#sidebar-overlay')
    const sidebar = this.querySelector('.sidebar')
    if (overlay && sidebar) {
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open')
        overlay.classList.remove('visible')
      })
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.attributeName === 'class') {
            if (sidebar.classList.contains('open')) {
              overlay.classList.add('visible')
            } else {
              overlay.classList.remove('visible')
            }
          }
        })
      })
      observer.observe(sidebar, { attributes: true })
    }
  }

  async loadProfile() {
    try {
      if (!window.auth) return
      const user = await window.auth.getUser()
      if (!user) return

      let name = user.email?.split('@')[0] || '?'
      let avatar = name.charAt(0).toUpperCase()

      if (window.profile) {
        try {
          const prof = await window.profile.getProfile(user.id)
          if (prof?.username)  { name = prof.username; avatar = name.charAt(0).toUpperCase() }
          if (prof?.avatar_url) {
            const el = document.getElementById('sidebar-avatar')
            if (el) {
              el.innerHTML = `<img src="${prof.avatar_url}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" onerror="this.parentElement.textContent='${avatar}'">`
              el.style.padding = '0'
            }
            document.getElementById('sidebar-name').textContent = name
            return
          }
        } catch (e) { /* profile table ยังไม่มี */ }
      }

      const nameEl   = document.getElementById('sidebar-name')
      const avatarEl = document.getElementById('sidebar-avatar')
      if (nameEl)   nameEl.textContent   = name
      if (avatarEl) avatarEl.textContent = avatar
    } catch (err) {
      console.warn('Sidebar profile load error:', err)
    }
  }
}

customElements.define('app-sidebar', AppSidebar)

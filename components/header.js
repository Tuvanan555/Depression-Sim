class AppHeader extends HTMLElement {
  connectedCallback() {
    this.titleText = this.getAttribute('title') || 'Depression Simulation'
    this.render()
    this.setupInteractions()
  }

  render() {
    this.innerHTML = `
      <header class="app-header">
        <button class="hamburger-btn" id="mobile-menu-btn" title="เปิด/ปิด เมนู">
          <span>☰</span>
        </button>
        <h1 class="header-title">${this.titleText}</h1>
        <div class="header-actions">
          <button class="btn btn-ghost btn-sm" id="logout-btn">
            <span>🚪</span> <span>ออกจากระบบ</span>
          </button>
        </div>
      </header>
    `
  }

  setupInteractions() {
    this.querySelector('#logout-btn')?.addEventListener('click', async () => {
      if (!window.auth) return
      try {
        if (window.ui) window.ui.showLoading('กำลังออกจากระบบ...')
        await window.auth.signOut()
      } catch (err) {
        console.error('Logout error:', err)
        if (window.ui) {
          window.ui.hideLoading()
          window.ui.showToast('เกิดข้อผิดพลาดในการออกจากระบบ', 'error')
        }
      }
    })

    this.querySelector('#mobile-menu-btn')?.addEventListener('click', () => {
      const sidebar = document.querySelector('app-sidebar aside')
      if (sidebar) sidebar.classList.toggle('open')
    })
  }
}

customElements.define('app-header', AppHeader)

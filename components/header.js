// <app-header> — แถบหัวเรื่องของหน้า (ปุ่มออกจากระบบ/เมนูย้ายไปอยู่ใน Glass Navbar และ Bottom Nav แล้ว)
class AppHeader extends HTMLElement {
  connectedCallback() {
    const title = this.getAttribute('title') || 'Depression Simulation'
    this.innerHTML = `
      <header class="app-header">
        <h1 class="header-title"></h1>
      </header>
    `
    this.querySelector('.header-title').textContent = title
  }
}

customElements.define('app-header', AppHeader)

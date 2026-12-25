// lib/ui.js — Shared UI helpers

let _loadingEl = null
let _toastEl = null

function ensureContainers() {
  if (!_loadingEl) {
    _loadingEl = document.getElementById('loading-overlay')
    if (!_loadingEl) {
      _loadingEl = document.createElement('div')
      _loadingEl.id = 'loading-overlay'
      _loadingEl.className = 'loading-overlay'
      _loadingEl.style.display = 'none'
      _loadingEl.innerHTML = `<div class="spinner"></div><div class="loading-text" id="loading-text">กำลังโหลด...</div>`
      document.body.appendChild(_loadingEl)
    }
  }
  if (!_toastEl) {
    _toastEl = document.getElementById('toast-container')
    if (!_toastEl) {
      _toastEl = document.createElement('div')
      _toastEl.id = 'toast-container'
      _toastEl.className = 'toast-container'
      document.body.appendChild(_toastEl)
    }
  }
}

export function showLoading(message = 'กำลังโหลด...') {
  ensureContainers()
  const textEl = document.getElementById('loading-text')
  if (textEl) textEl.textContent = message
  if (_loadingEl) _loadingEl.style.display = 'flex'
}

export function hideLoading() {
  ensureContainers()
  if (_loadingEl) _loadingEl.style.display = 'none'
}

export function showToast(message, type = 'success', duration = 3500) {
  ensureContainers()
  const icons = { success: svgIcon('check-circle'), error: svgIcon('x-circle'), warning: svgIcon('alert-triangle'), info: svgIcon('info') }
  const toast = document.createElement('div')
  toast.className = `toast ${type}`
  toast.innerHTML = `<span>${icons[type] || svgIcon('message-circle')}</span><span>${message}</span>`
  _toastEl.appendChild(toast)

  setTimeout(() => {
    toast.style.cssText = 'opacity:0;transform:translateX(20px);transition:0.3s ease;'
    setTimeout(() => toast.remove(), 320)
  }, duration)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('th-TH', {
    year: 'numeric', month: 'long', day: 'numeric'
  })
}

export function pct(score, total) {
  if (!total) return 0
  return Math.round((score / total) * 100)
}

window.ui = { showLoading, hideLoading, showToast, formatDate, pct }

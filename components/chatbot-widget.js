import { sendChatMessage } from '../lib/chatbot.js';

// เลือกข้อความ error ที่ตรงกับสาเหตุจริง แทนข้อความทั่วไปที่ผู้ใช้ทำอะไรต่อไม่ถูก
function chatErrorMessage(error) {
  if (error?.status === 429) {
    return 'ตอนนี้มีคนใช้งาน MindBot เยอะพอดีค่ะ กรุณารอสักครู่แล้วลองส่งข้อความอีกครั้งนะคะ 🙏';
  }
  if (error instanceof TypeError) {
    // fetch() throws a bare TypeError เมื่อเชื่อมต่อเครือข่ายไม่ได้เลย (ไม่ใช่ error จาก server)
    return 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ค่ะ กรุณาตรวจสอบสัญญาณอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
  }
  return 'ขออภัยค่ะ เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง';
}

class ChatbotWidget extends HTMLElement {
  constructor() {
    super();
    this.history = [];
  }

  connectedCallback() {
    this.render();
    this.setupInteractions();
  }

  render() {
    this.innerHTML = `
      <style>
        .chat-body { flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; background: #f9f9f9; }
        .chat-msg { max-width: 85%; padding: 10px 14px; border-radius: 12px; font-size: 14px; line-height: 1.4; word-wrap: break-word; }
        .msg-user { align-self: flex-end; background: var(--accent); color: white; border-bottom-right-radius: 4px; }
        .msg-bot { align-self: flex-start; background: white; border: 1px solid var(--border); color: var(--text-primary); border-bottom-left-radius: 4px; }
        .chat-input-area { padding: 12px; border-top: 1px solid var(--border); display: flex; gap: 8px; background: white; }
        .chat-input { flex: 1; padding: 10px 14px; border: 1px solid var(--border); border-radius: 20px; font-size: 14px; outline: none; transition: border-color 0.2s; }
        .chat-input:focus { border-color: var(--accent); }
        .chat-send { background: var(--accent); color: white; border: none; width: 40px; height: 40px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; }
        .chat-send:hover { background: var(--accent-hover); }
        .chat-send:disabled { background: var(--border); cursor: not-allowed; }
        .typing-indicator { align-self: flex-start; font-size: 12px; color: var(--text-muted); padding: 4px 8px; display: none; }
      </style>

      <button class="chatbot-fab" id="chatbot-fab" aria-label="เปิดแชท MindBot">
        ${svgIcon('message-circle')}
      </button>

      <div class="chatbot-panel" id="chatbot-panel">
        <div class="chatbot-header">
          <div class="chatbot-avatar">${svgIcon('brain')}</div>
          <div>
            <div class="chatbot-hname">MindBot</div>
            <div class="chatbot-hstatus">พร้อมให้คำปรึกษา</div>
          </div>
          <button class="chatbot-close" id="chatbot-close" aria-label="ปิดแชท">${svgIcon('x')}</button>
        </div>
        <div class="chat-body" id="chat-body">
          <div class="chat-msg msg-bot">สวัสดีค่ะ! ฉัน MindBot ยินดีรับฟังและให้คำปรึกษาเกี่ยวกับสุขภาพจิตนะคะ มีอะไรให้ช่วยไหม?</div>
        </div>
        <div class="typing-indicator" id="typing-indicator">MindBot กำลังพิมพ์...</div>
        <div class="chat-input-area">
          <input type="text" class="chat-input" id="chat-input" placeholder="พิมพ์ข้อความที่นี่..." autocomplete="off">
          <button class="chat-send" id="chat-send" aria-label="ส่งข้อความ">${svgIcon('send')}</button>
        </div>
      </div>
    `;
  }

  setupInteractions() {
    const fab = this.querySelector('#chatbot-fab');
    const panel = this.querySelector('#chatbot-panel');
    const closeBtn = this.querySelector('#chatbot-close');
    const input = this.querySelector('#chat-input');
    const sendBtn = this.querySelector('#chat-send');
    const body = this.querySelector('#chat-body');
    const typingInd = this.querySelector('#typing-indicator');

    // ── ลากย้ายปุ่มแชทได้อิสระ (จำตำแหน่งไว้) ──
    const POS_KEY = 'mindbot_fab_pos';
    const place = (x, y) => {
      const size = fab.offsetWidth || 56;
      x = Math.min(Math.max(8, x), window.innerWidth - size - 8);
      y = Math.min(Math.max(8, y), window.innerHeight - size - 8);
      for (const [k, v] of [['left', x + 'px'], ['top', y + 'px'], ['right', 'auto'], ['bottom', 'auto']]) {
        fab.style.setProperty(k, v, 'important');
      }
      return { x, y };
    };
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (saved) place(saved.x, saved.y);
    } catch (e) { /* ignore */ }
    window.addEventListener('resize', () => {
      if (fab.style.left) place(parseFloat(fab.style.left), parseFloat(fab.style.top));
    });

    let drag = null, moved = false;
    fab.classList.add('drag-fab');
    fab.addEventListener('pointerdown', e => {
      const r = fab.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY };
      moved = false;
      fab.setPointerCapture(e.pointerId);
    });
    fab.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      moved = true;
      place(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    const endDrag = () => {
      if (drag && moved) {
        localStorage.setItem(POS_KEY, JSON.stringify({ x: parseFloat(fab.style.left), y: parseFloat(fab.style.top) }));
      }
      drag = null;
    };
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);
    fab.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);

    fab.addEventListener('click', () => {
      panel.classList.toggle('open');
      if (panel.classList.contains('open')) input.focus();
    });

    closeBtn.addEventListener('click', () => {
      panel.classList.remove('open');
    });

    const addMessage = (text, sender) => {
      const msgDiv = document.createElement('div');
      msgDiv.className = `chat-msg msg-${sender}`;
      msgDiv.textContent = text;
      body.appendChild(msgDiv);
      body.scrollTop = body.scrollHeight;
    };

    const handleSend = async () => {
      const text = input.value.trim();
      if (!text) return;

      input.value = '';
      sendBtn.disabled = true;
      input.disabled = true;

      addMessage(text, 'user');

      typingInd.style.display = 'block';
      body.scrollTop = body.scrollHeight;

      try {
        const response = await sendChatMessage(this.history, text);
        this.history.push({ role: 'user', content: text });
        this.history.push({ role: 'assistant', content: response });
        if (this.history.length > 20) this.history = this.history.slice(-20);
        addMessage(response, 'bot');
      } catch (error) {
        console.error('Chat error:', error);
        addMessage(chatErrorMessage(error), 'bot');
      } finally {
        typingInd.style.display = 'none';
        sendBtn.disabled = false;
        input.disabled = false;
        input.focus();
      }
    };

    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }
}

customElements.define('chatbot-widget', ChatbotWidget);

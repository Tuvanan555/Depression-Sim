// m/mobile.js — พฤติกรรมเฉพาะชุดหน้ามือถือ (โหลดแบบ defer จากทุกหน้าใน m/)
(function () {
  // ── Accordion: การ์ดที่มีหัวข้อ .section-header ยาวเกินไป → พับเก็บ กดหัวข้อเพื่อเปิด ──
  // ใช้กับหน้าความคืบหน้า (progress.html) ย้าย node เดิมเข้าไปใน wrapper (ไม่ clone)
  // จึงไม่กระทบโค้ดของหน้าที่หา element ด้วย getElementById
  function accordionize() {
    var cards = Array.prototype.filter.call(
      document.querySelectorAll('.app-main .card'),
      function (c) { return c.firstElementChild && c.firstElementChild.classList.contains('section-header'); }
    );
    if (!cards.length) return;

    cards.forEach(function (card, i) {
      var head = card.firstElementChild;
      var body = document.createElement('div');
      body.className = 'acc-body';
      body.id = 'acc-body-' + i;
      while (head.nextSibling) body.appendChild(head.nextSibling);
      card.appendChild(body);

      card.classList.add('acc');
      head.classList.add('acc-head');
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', 'false');
      head.setAttribute('aria-controls', body.id);
      var chev = document.createElement('span');
      chev.className = 'acc-chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '›';
      head.appendChild(chev);

      function toggle() {
        var open = card.classList.toggle('acc-open');
        head.setAttribute('aria-expanded', String(open));
        syncAll();
      }
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    // ปุ่ม "เปิดทั้งหมด / ปิดทั้งหมด"
    var first = cards[0];
    var bar = document.createElement('div');
    bar.className = 'acc-bar';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'acc-all';
    bar.appendChild(btn);
    first.parentNode.insertBefore(bar, first);

    function syncAll() {
      var allOpen = cards.every(function (c) { return c.classList.contains('acc-open'); });
      btn.textContent = allOpen ? 'ปิดทั้งหมด' : 'เปิดดูทั้งหมด';
    }
    btn.addEventListener('click', function () {
      var allOpen = cards.every(function (c) { return c.classList.contains('acc-open'); });
      cards.forEach(function (c) {
        c.classList.toggle('acc-open', !allOpen);
        c.firstElementChild.setAttribute('aria-expanded', String(!allOpen));
      });
      syncAll();
    });
    syncAll();
  }

  if (/progress\.html$/.test(location.pathname)) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', accordionize);
    else accordionize();
  }
})();

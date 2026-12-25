// lib/device-redirect.js — คลาสสิกสคริปต์ (ไม่ใช่ module) วางไว้ต้น <head> ของทุกหน้า
// โทรศัพท์ (จอ ≤768px หรือ UA มือถือ) → /m/<หน้า>.html   |   จอใหญ่ → /pages/<หน้า>.html
// ผู้ใช้สลับเองได้: ?view=desktop|mobile (จำไว้ใน localStorage) หรือปุ่ม "ดูแบบเดสก์ท็อป"
(function () {
  var KEY = 'view_mode';
  var m = location.search.match(/[?&]view=(desktop|mobile)/);
  if (m) { try { localStorage.setItem(KEY, m[1]); } catch (e) {} }

  function pref() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function isPhone() {
    var ua = /Android.+Mobile|iPhone|iPod|Windows Phone|Mobile Safari/i.test(navigator.userAgent);
    return ua || window.matchMedia('(max-width: 768px)').matches;
  }

  window.deviceView = {
    set: function (v) {
      try { localStorage.setItem(KEY, v); } catch (e) {}
      var p = location.pathname;
      if (v === 'desktop' && p.indexOf('/m/') !== -1) location.href = p.replace('/m/', '/pages/') + location.search.replace(/[?&]view=\w+/, '') + location.hash;
      else if (v === 'mobile' && p.indexOf('/pages/') !== -1) location.href = p.replace('/pages/', '/m/') + location.search.replace(/[?&]view=\w+/, '') + location.hash;
      else location.reload();
    }
  };

  var p = location.pathname;
  var inMobile = p.indexOf('/m/') !== -1;
  var inPages = p.indexOf('/pages/') !== -1 && p.indexOf('/pages/auth/') === -1;
  if (!inMobile && !inPages) return;

  var want = pref() || (isPhone() ? 'mobile' : 'desktop');
  var tail = location.search.replace(/([?&])view=\w+&?/, '$1').replace(/[?&]$/, '') + location.hash;
  if (want === 'mobile' && inPages) location.replace(p.replace('/pages/', '/m/') + tail);
  else if (want === 'desktop' && inMobile) location.replace(p.replace('/m/', '/pages/') + tail);
})();

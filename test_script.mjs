
    // Using type="module" ensures this runs after all other module scripts
    try {
      // ซ่อนหน้าต่างเตือน file:// หาก JS module ทำงานได้ปกติ
      const warningEl = document.getElementById('no-js-warning');
      if (warningEl) warningEl.style.display = 'none';

      const user = await window.guard.setupProtectedRoute();
      if (!user) return;

      // Make sure profile exists before fetching
      if (window.profile && window.profile.ensureUserProfile) {
        await window.profile.ensureUserProfile(user);
      }

      const profile = await window.profile.getProfile(user.id);
      if (!profile) {
        window.location.href = 'login.html';
        return;
      }

      const name = profile.username || 'ผู้ใช้งาน';
      document.getElementById('user-display-name').textContent = name;
      document.getElementById('user-display-name2').textContent = name;

      // ยังไม่ทำ pre-test
      if (!profile.pretest_done) {
        document.getElementById('pretest-gate').style.display = 'block';
        // แสดง preview chapters แบบล็อค
        const chapters = window.content.getAllChapters();
        const preview = document.getElementById('locked-preview');
        preview.innerHTML = chapters.map(ch => `
            <div class="chapter-card locked" style="--chapter-color: ${ch.color}">
              <span class="chapter-icon">🔒</span>
              <h3 class="chapter-title">${ch.title}</h3>
              <p class="chapter-desc">${ch.description}</p>
            </div>
          `).join('');
        return;
      }

      // ทำ pre-test แล้ว — แสดง dashboard หลัก
      document.getElementById('dashboard-main').style.display = 'block';

      const progressList = await window.data.getUserProgress(user.id);
      const chapters = window.content.getAllChapters();

      const totalStages = chapters.reduce((s, ch) => s + ch.stages.length, 0);
      const completedStages = progressList.filter(p => p.completed).length;
      const progressPercent = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

      document.getElementById('stat-progress').textContent = progressPercent + '%';
      document.getElementById('stat-score').textContent = completedStages;

      // Render chapters
      const container = document.getElementById('chapter-container');
      container.innerHTML = '';
      chapters.forEach((chapter, index) => {
        const chCompleted = progressList.filter(
          p => p.chapter_id === chapter.id && p.completed
        ).length;
        const isCompleted = chCompleted === chapter.stages.length && chapter.stages.length > 0;

        let isLocked = false;
        if (index > 0) {
          const prev = chapters[index - 1];
          const prevCompleted = progressList.filter(
            p => p.chapter_id === prev.id && p.completed
          ).length;
          if (prevCompleted < prev.stages.length) isLocked = true;
        }

        const pct = chapter.stages.length > 0
          ? Math.round((chCompleted / chapter.stages.length) * 100) : 0;

        const card = document.createElement('div');
        card.className = `chapter-card ${isLocked ? 'locked' : ''} ${isCompleted ? 'completed' : ''}`;
        card.style.setProperty('--chapter-color', chapter.color);
        card.innerHTML = `
            <span class="chapter-icon">${isLocked ? '🔒' : chapter.icon}</span>
            <h3 class="chapter-title">${chapter.title}</h3>
            <p class="chapter-desc">${chapter.description}</p>
            <div class="progress" style="margin-top: auto;">
              <div class="progress-bar" style="width:${pct}%; background-color:${isCompleted ? 'var(--mint)' : chapter.color};"></div>
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:8px;text-align:right;">
              ${chCompleted} / ${chapter.stages.length} ด่าน
            </div>
          `;

        if (!isLocked) {
          card.style.cursor = 'pointer';
          card.addEventListener('click', () => {
            window.location.href = `chapter.html?id=${chapter.id}`;
          });
          }
          container.appendChild(card);
        });

        // Onboarding
        if (profile.is_new_user && !profile.onboarding_done) {
          setTimeout(() => {
            const ob = document.getElementById('onboarding');
            if (ob && ob.startOnboarding) ob.startOnboarding();
          }, 600);
        }
      } catch (err) {
        console.error('Dashboard Error:', err);
        if (window.ui) {
          window.ui.showToast('เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + err.message, 'error');
        } else {
          alert('เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + err.message);
        }
      }
  
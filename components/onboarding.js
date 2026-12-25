class AppOnboarding extends HTMLElement {
  constructor() {
    super();
    this.currentStep = 0;
  }

  get steps() {
    return [
      {
        target: null,
        title: `ยินดีต้อนรับสู่ Depression Simulation! ${svgIcon('party-popper')}`,
        text: 'แพลตฟอร์มนี้จะช่วยให้คุณเรียนรู้และเข้าใจโรคซึมเศร้าผ่านบทเรียนแบบอินเทอร์แอคทีฟ มาเริ่มทัวร์แนะนำสั้นๆ กัน!',
        align: 'center'
      },
      {
        target: window.innerWidth <= 768 ? '.bottom-nav' : '.gn-links',
        title: `เมนูหลัก ${svgIcon('book-open')}`,
        text: window.innerWidth <= 768
          ? 'ใช้แถบเมนูด้านล่างเพื่อไปยังแผนที่บทเรียน แบบประเมิน และดูความคืบหน้าของคุณ'
          : 'ใช้แถบเมนูด้านบนเพื่อไปยังส่วนต่างๆ ได้แก่ แผนที่บทเรียน แบบประเมิน และดูความคืบหน้าของคุณ',
        align: window.innerWidth <= 768 ? 'top-left' : 'right'
      },
      {
        target: '#chatbot-fab',
        title: `MindBot ผู้ช่วย AI ${svgIcon('bot')}`,
        text: 'กดปุ่มนี้เพื่อคุยกับ MindBot ตอบคำถาม ให้คำปรึกษาเบื้องต้น และรับฟังคุณตลอด 24 ชั่วโมง',
        align: 'top-left'
      }
    ];
  }

  connectedCallback() {
    // Render only if needed
  }

  async startOnboarding() {
    try {
      const user = await window.auth.getUser();
      if (!user) return;

      const profile = await window.profile.getProfile(user.id);
      if (!profile || profile.onboarding_done) return;

      this.render();
      this.showStep(0);
    } catch (e) {
      console.warn('Failed to start onboarding', e);
    }
  }

  render() {
    this.innerHTML = `
      <div class="onboarding-dim" id="onboarding-dim"></div>
      <div class="highlight-ring" id="highlight-ring" style="display: none;"></div>
      <div class="onboarding-tip" id="onboarding-tip" style="display: none;">
        <div class="tip-step" id="tip-step">1/3</div>
        <div class="tip-title" id="tip-title"></div>
        <div class="tip-text" id="tip-text"></div>
        <div class="tip-actions">
          <button class="btn btn-ghost btn-sm" id="btn-skip">ข้าม</button>
          <button class="btn btn-primary btn-sm" id="btn-next">ถัดไป ${svgIcon('arrow-right')}</button>
        </div>
      </div>
    `;

    this.querySelector('#btn-skip').addEventListener('click', () => this.finish());
    this.querySelector('#btn-next').addEventListener('click', () => {
      const steps = this.steps;
      if (this.currentStep < steps.length - 1) {
        this.currentStep++;
        this.showStep(this.currentStep);
      } else {
        this.finish();
      }
    });
  }

  showStep(index) {
    const steps = this.steps;
    const step = steps[index];
    const tip = this.querySelector('#onboarding-tip');
    const ring = this.querySelector('#highlight-ring');
    
    this.querySelector('#tip-step').textContent = `${index + 1}/${steps.length}`;
    this.querySelector('#tip-title').innerHTML = step.title;
    this.querySelector('#tip-text').textContent = step.text;

    // Update next button label for last step
    const nextBtn = this.querySelector('#btn-next');
    nextBtn.innerHTML = index === steps.length - 1 ? `เริ่มเลย! ${svgIcon('rocket')}` : `ถัดไป ${svgIcon('arrow-right')}`;

    tip.style.display = 'block';

    if (step.target) {
      const el = document.querySelector(step.target);
      if (el) {
        const rect = el.getBoundingClientRect();
        ring.style.display = 'block';
        ring.style.left = `${rect.left - 8}px`;
        ring.style.top = `${rect.top - 8}px`;
        ring.style.width = `${rect.width + 16}px`;
        ring.style.height = `${rect.height + 16}px`;

        if (step.align === 'right') {
          tip.style.left = `${rect.right + 24}px`;
          tip.style.top = `${rect.top}px`;
          tip.style.right = 'auto';
          tip.style.bottom = 'auto';
          tip.style.transform = 'none';
        } else if (step.align === 'top-left') {
          tip.style.left = 'auto';
          tip.style.top = 'auto';
          tip.style.right = `${window.innerWidth - rect.left + 24}px`;
          tip.style.bottom = `${window.innerHeight - rect.top}px`;
          tip.style.transform = 'none';
        }
      } else {
        // เป้าหมายของ step นี้หาไม่เจอในหน้านี้ — เคลียร์ตำแหน่งเดิมแทนที่จะปล่อยค้างจาก step ก่อนหน้า
        ring.style.display = 'none';
        tip.style.left = '50%';
        tip.style.top = '50%';
        tip.style.right = 'auto';
        tip.style.bottom = 'auto';
        tip.style.transform = 'translate(-50%, -50%)';
      }
    } else {
      ring.style.display = 'none';
      tip.style.left = '50%';
      tip.style.top = '50%';
      tip.style.right = 'auto';
      tip.style.bottom = 'auto';
      tip.style.transform = 'translate(-50%, -50%)';
    }
  }

  async finish() {
    this.innerHTML = ''; // remove elements
    try {
      const user = await window.auth.getUser();
      if (user) {
        await window.profile.markOnboardingDone(user.id);
      }
    } catch (e) {
      console.error('Failed to mark onboarding as done', e);
    }
  }
}

customElements.define('app-onboarding', AppOnboarding);

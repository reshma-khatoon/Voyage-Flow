console.log('script.js loaded');
window.addEventListener('error', (e) => {
  console.error('Global error caught:', e.message, e.error || '');
});

const assistantToggle = document.getElementById('assistantToggle');
const assistantWidget = document.getElementById('assistantWidget');
const assistantClose = document.getElementById('assistantClose');
const heroSearch = document.getElementById('heroSearch');
const heroExplore = document.getElementById('heroExplore');

if (assistantToggle && assistantWidget) {
  assistantToggle.addEventListener('click', () => {
    console.log('assistant toggle clicked');
    assistantWidget.style.display = assistantWidget.style.display === 'flex' ? 'none' : 'flex';
  });
}

if (assistantClose && assistantWidget) {
  assistantClose.addEventListener('click', () => {
    assistantWidget.style.display = 'none';
  });
}

if (heroSearch) {
  heroSearch.addEventListener('submit', event => {
    event.preventDefault();
    const input = heroSearch.querySelector('input');
    const query = input ? input.value.trim() : '';
    console.log('heroSearch submitted, query=', query);
    if (!query) {
      alert('Type a destination, theme, or mood to begin your trip.');
      return;
    }
    alert(`Searching for travel inspiration around "${query}"...`);
  });
}

if (heroExplore) {
  heroExplore.addEventListener('click', (ev) => {
    console.log('heroExplore clicked, dataset=', heroExplore.dataset);
    const target = heroExplore.dataset.target;
    if (target) {
      // trigger animated exit then navigate
      const pageShell = document.querySelector('.page-shell');
      if (pageShell) {
        pageShell.classList.add('page-exit');
        setTimeout(() => { window.location.href = target; }, 360);
        return;
      }
      window.location.href = target;
      return;
    }
    const section = document.querySelector('#discover');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('section, .glass-card').forEach(section => {
  observer.observe(section);
});

// Page enter/exit animation for internal navigation
const pageShell = document.querySelector('.page-shell');
if (pageShell) {
  // start with enter state then remove to animate in
  pageShell.classList.add('page-enter');
  requestAnimationFrame(() => requestAnimationFrame(() => pageShell.classList.remove('page-enter')));

  // intercept internal link clicks and animate
  document.querySelectorAll('a[href]').forEach(link => {
    try {
      const url = new URL(link.href);
      if (url.origin !== location.origin) return; // external
    } catch (e) {
      return;
    }
    // skip anchor links on the same page
    if (link.getAttribute('href').startsWith('#')) return;
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('mailto:')) return;
      console.log('intercepting internal link click ->', href);
      e.preventDefault();
      pageShell.classList.add('page-exit');
      setTimeout(() => { window.location.href = href; }, 360);
    });
  });
}

console.log('Navigation interception set up');

// --- Sign-in modal injection and auth handling ---
const ensureAuthModal = () => {
  if (document.getElementById('authModal')) return;
  const modal = document.createElement('div');
  modal.id = 'authModal';
  modal.innerHTML = `
    <div class="auth-backdrop" id="authBackdrop">
      <div class="auth-modal">
        <button class="auth-close" id="authClose">×</button>
        <h3>Sign in to VoyageFlow</h3>
        <form id="authForm">
          <label>Email<input type="email" name="email" required /></label>
          <label>Password<input type="password" name="password" required /></label>
          <label class="remember"><input type="checkbox" name="rememberMe" /> Remember me</label>
          <div class="auth-actions">
            <button type="submit" class="btn btn-primary">Sign In</button>
            <button type="button" class="btn btn-secondary" id="authCancel">Cancel</button>
          </div>
          <div id="authMsg" aria-live="polite" style="margin-top:10px;color:var(--muted);"></div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // simple styles (kept here to avoid editing many HTML files)
  const style = document.createElement('style');
  style.textContent = `
    #authModal .auth-backdrop { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; z-index:60; }
    #authModal .auth-modal { background:var(--surface-strong); padding:22px; border-radius:14px; width:320px; box-shadow:var(--shadow); }
    #authModal input[type=email], #authModal input[type=password] { width:100%; padding:10px; margin-top:6px; margin-bottom:10px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); background:transparent; color:var(--text); }
    #authModal .auth-close { float:right; background:transparent; border:none; font-size:20px; cursor:pointer; }
    #authModal .auth-actions { display:flex; gap:10px; justify-content:flex-end; margin-top:6px; }
    #authModal label { display:block; font-size:0.9rem; color:var(--muted); }
    #authModal .remember { display:flex; align-items:center; gap:8px; margin-top:4px; }
  `;
  document.head.appendChild(style);

  const authBackdrop = document.getElementById('authBackdrop');
  const authClose = document.getElementById('authClose');
  const authCancel = document.getElementById('authCancel');
  const authForm = document.getElementById('authForm');
  const authMsg = document.getElementById('authMsg');

  const hide = () => { modal.style.display = 'none'; };
  const show = () => { modal.style.display = 'block'; authMsg.textContent = ''; };

  authBackdrop.addEventListener('click', (e) => { if (e.target === authBackdrop) hide(); });
  authClose.addEventListener('click', hide);
  authCancel.addEventListener('click', hide);

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authMsg.textContent = 'Signing in...';
    const form = new FormData(authForm);
    const payload = { email: form.get('email'), password: form.get('password'), rememberMe: !!form.get('rememberMe') };
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'include'
      });
      const data = await resp.json();
      if (!resp.ok) {
        authMsg.textContent = data && data.error ? data.error : (data.message || 'Login failed');
        return;
      }
      authMsg.textContent = 'Signed in successfully';
      setTimeout(() => hide(), 800);
      // optionally update UI: replace Sign In button with user name
      const signBtns = document.querySelectorAll('.btn-glow');
      signBtns.forEach(b => { b.textContent = 'Account'; b.classList.remove('btn-glow'); });
    } catch (err) {
      authMsg.textContent = 'Unable to reach server. Is backend running?';
    }
  });
};

// attach to sign in buttons
document.querySelectorAll('.btn-glow').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAuthModal();
    const modal = document.getElementById('authModal');
    if (modal) modal.style.display = 'block';
  });
});

console.log('script.js loaded');
window.addEventListener('error', (e) => {
  console.error('Global error caught:', e.message, e.error || '');
});

const state = { user: null };

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('section, .glass-card').forEach((section) => {
  observer.observe(section);
});

const pageShell = document.querySelector('.page-shell');
if (pageShell) {
  pageShell.classList.add('page-enter');
  requestAnimationFrame(() => requestAnimationFrame(() => pageShell.classList.remove('page-enter')));

  document.querySelectorAll('a[href]').forEach((link) => {
    try {
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
    } catch (error) {
      return;
    }
    if (link.getAttribute('href').startsWith('#')) return;
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('mailto:')) return;
      event.preventDefault();
      pageShell.classList.add('page-exit');
      setTimeout(() => { window.location.href = href; }, 360);
    });
  });
}

const showToast = (message, tone = 'info') => {
  let toast = document.getElementById('voyageToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'voyageToast';
    toast.className = 'voyage-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.dataset.tone = tone;
  toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove('show'), 2600);
};

const setAuthUI = (user) => {
  state.user = user;
  document.querySelectorAll('.btn-glow').forEach((button) => {
    if (user) {
      button.textContent = `Hi, ${user.name.split(' ')[0]}`;
      button.classList.remove('btn-glow');
      button.classList.add('btn-secondary');
    } else {
      button.textContent = 'Sign In';
      button.classList.add('btn-glow');
      button.classList.remove('btn-secondary');
    }
  });
};

const ensureAuthModal = () => {
  if (document.getElementById('authModal')) return;
  const modal = document.createElement('div');
  modal.id = 'authModal';
  modal.innerHTML = `
    <div class="auth-backdrop" id="authBackdrop">
      <div class="auth-modal">
        <button class="auth-close" id="authClose">×</button>
        <h3 id="authTitle">Sign in to VoyageFlow</h3>
        <p class="auth-switch">Need an account? <a href="#" id="authToggleMode">Create one</a></p>
        <form id="authForm">
          <label class="auth-field">Name<input type="text" name="name" /></label>
          <label class="auth-field">Email<input type="email" name="email" required /></label>
          <label class="auth-field">Password<input type="password" name="password" required /></label>
          <div class="auth-actions">
            <button type="submit" class="btn btn-primary" id="authSubmit">Sign In</button>
            <button type="button" class="btn btn-secondary" id="authCancel">Cancel</button>
          </div>
          <div id="authMsg" aria-live="polite"></div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const authBackdrop = document.getElementById('authBackdrop');
  const authClose = document.getElementById('authClose');
  const authCancel = document.getElementById('authCancel');
  const authForm = document.getElementById('authForm');
  const authMsg = document.getElementById('authMsg');
  const authTitle = document.getElementById('authTitle');
  const authToggleMode = document.getElementById('authToggleMode');
  const authSubmit = document.getElementById('authSubmit');

  let mode = 'login';

  const hide = () => { modal.style.display = 'none'; };
  const show = () => { modal.style.display = 'flex'; authMsg.textContent = ''; };

  authBackdrop.addEventListener('click', (event) => { if (event.target === authBackdrop) hide(); });
  authClose.addEventListener('click', hide);
  authCancel.addEventListener('click', hide);
  authToggleMode.addEventListener('click', (event) => {
    event.preventDefault();
    mode = mode === 'login' ? 'register' : 'login';
    authTitle.textContent = mode === 'login' ? 'Sign in to VoyageFlow' : 'Create your VoyageFlow account';
    authSubmit.textContent = mode === 'login' ? 'Sign In' : 'Create Account';
    authToggleMode.textContent = mode === 'login' ? 'Create one' : 'Sign in instead';
    authForm.querySelector('input[name="name"]').parentElement.style.display = mode === 'register' ? 'block' : 'none';
  });

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    authMsg.textContent = 'Working...';
    const form = new FormData(authForm);
    const payload = {
      email: form.get('email'),
      password: form.get('password')
    };
    if (mode === 'register') {
      payload.name = form.get('name');
    }

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok) {
        authMsg.textContent = data.error || 'That request could not be completed.';
        return;
      }
      setAuthUI(data.user);
      authMsg.textContent = mode === 'register' ? 'Account created successfully.' : 'Signed in successfully.';
      showToast(mode === 'register' ? 'Welcome aboard!' : 'You are signed in.');
      setTimeout(hide, 900);
    } catch (error) {
      authMsg.textContent = 'The backend is unavailable. Start the server and try again.';
    }
  });

  show();
};

const openAuthModal = (event) => {
  if (event) event.preventDefault();
  ensureAuthModal();
}

document.querySelectorAll('.btn-glow').forEach((button) => {
  button.addEventListener('click', openAuthModal);
});

const runSearch = async (query, location = '', category = '') => {
  if (!query) {
    showToast('Type a destination or mood to begin your trip.', 'warning');
    return;
  }

  try {
    const params = new URLSearchParams({ q: query, location, category });
    const response = await fetch(`/api/search?${params.toString()}`, { credentials: 'include' });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Search failed');
    }
    showSearchResults(data);
    showToast(`Found ${data.count} matching ideas for ${query}.`, 'success');
  } catch (error) {
    showToast(error.message, 'warning');
  }
};

const showSearchResults = (data) => {
  let panel = document.getElementById('searchResultsPanel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'searchResultsPanel';
    document.body.appendChild(panel);
  }

  panel.innerHTML = `
    <div class="result-panel">
      <div class="result-panel__header">
        <h3>Travel inspiration</h3>
        <button class="result-close" id="resultClose">×</button>
      </div>
      <p>${data.suggestions.length ? 'Here are a few curated ideas to explore.' : 'No exact matches yet, but these options are a great starting point.'}</p>
      <div class="result-list">
        ${(data.data.destinations || []).slice(0, 3).map((item) => `<article class="result-card"><strong>${item.name}</strong><span>${item.description}</span></article>`).join('')}
        ${(data.data.hotels || []).slice(0, 2).map((item) => `<article class="result-card"><strong>${item.name}</strong><span>${item.address}</span></article>`).join('')}
      </div>
      <div class="result-footer">
        <strong>Trending:</strong>
        <span>${(data.trending || []).slice(0, 3).join(' • ')}</span>
      </div>
    </div>
  `;

  document.getElementById('resultClose').addEventListener('click', () => { panel.remove(); });
};

document.querySelectorAll('.search-panel').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.querySelector('input');
    runSearch(input ? input.value.trim() : '');
  });
});

const heroExplore = document.getElementById('heroExplore');
if (heroExplore) {
  heroExplore.addEventListener('click', () => {
    const target = heroExplore.dataset.target || '#discover';
    const section = target.startsWith('#') ? document.querySelector(target) : document.querySelector(target);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    } else if (target) {
      window.location.href = target;
    }
    showToast('A fresh route is ready to explore.', 'success');
  });
}

document.querySelectorAll('.filter-bar button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter-bar button').forEach((chip) => chip.classList.remove('active'));
    button.classList.add('active');
    const filter = button.textContent.trim().toLowerCase();
    document.querySelectorAll('.destination-card').forEach((card) => {
      const text = card.textContent.toLowerCase();
      card.style.display = filter === 'all' || text.includes(filter) ? 'block' : 'none';
    });
  });
});

document.querySelectorAll('.option-group button').forEach((button) => {
  button.addEventListener('click', () => {
    const group = button.parentElement;
    group.querySelectorAll('button').forEach((chip) => chip.classList.remove('active'));
    button.classList.add('active');
  });
});

const budgetRange = document.getElementById('budget-range');
const budgetValue = document.querySelector('.range-value');
if (budgetRange && budgetValue) {
  budgetRange.addEventListener('input', () => {
    budgetValue.textContent = `$${Number(budgetRange.value).toLocaleString()} budget`;
  });
}

const plannerButton = document.querySelector('.planner-panel .btn-primary');
if (plannerButton) {
  plannerButton.addEventListener('click', async () => {
    const destination = document.getElementById('destination-select')?.value || 'Tokyo';
    const budget = document.getElementById('budget-range')?.value || '2200';
    const days = document.querySelector('.option-group .active')?.textContent?.trim().split(' ')[0] || '10';
    try {
      const response = await fetch('/api/planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination, budget, days, style: 'Adventure' }),
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Itinerary generation failed');
      const result = document.createElement('div');
      result.className = 'planner-result';
      result.innerHTML = `
        <h4>Generated itinerary</h4>
        <p><strong>${data.destination}</strong> • ${data.city}</p>
        <p>${data.estimatedCost} estimated • ${data.notes[0]}</p>
        <ul>${data.itinerary.map((step) => `<li><strong>Day ${step.day}:</strong> ${step.plan}</li>`).join('')}</ul>
      `;
      const existing = document.querySelector('.planner-result');
      if (existing) existing.remove();
      plannerButton.insertAdjacentElement('afterend', result);
      showToast('Your itinerary is ready.', 'success');
    } catch (error) {
      showToast(error.message, 'warning');
    }
  });
}

const homeBrowseButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Browse Stays & Gallery'));
if (homeBrowseButton) {
  homeBrowseButton.addEventListener('click', () => {
    window.location.href = 'stay.html';
  });
}

const discoverListButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('View destination list'));
if (discoverListButton) {
  discoverListButton.addEventListener('click', () => {
    runSearch('luxury retreat');
  });
}

const assistantToggle = document.getElementById('assistantToggle');
const assistantWidget = document.getElementById('assistantWidget');
const assistantClose = document.getElementById('assistantClose');
if (assistantToggle && assistantWidget) {
  assistantToggle.addEventListener('click', () => {
    assistantWidget.style.display = assistantWidget.style.display === 'flex' ? 'none' : 'flex';
  });
}
if (assistantClose && assistantWidget) {
  assistantClose.addEventListener('click', () => {
    assistantWidget.style.display = 'none';
  });
}
const assistantButton = assistantWidget?.querySelector('.btn-primary');
if (assistantButton) {
  assistantButton.addEventListener('click', async () => {
    const message = window.prompt('Ask the assistant for itinerary help, packing tips, or a travel mood.');
    if (!message) return;
    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
        credentials: 'include'
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Assistant reply failed');
      assistantWidget.querySelector('.assistant-body p').textContent = data.reply;
      showToast('Assistant reply received.', 'success');
    } catch (error) {
      showToast(error.message, 'warning');
    }
  });
}

fetch('/api/auth/me', { credentials: 'include' })
  .then((response) => response.ok ? response.json() : null)
  .then((data) => {
    if (data && data.user) {
      setAuthUI(data.user);
    }
  })
  .catch(() => {});

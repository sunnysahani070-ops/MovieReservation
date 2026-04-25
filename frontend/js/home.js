'use strict';

/* ── Auth Modal ─────────────────────────────────────────── */
let authMode = 'login';
const overlay = document.getElementById('auth-modal');
const titleEl = document.getElementById('auth-title');
const formEl  = document.getElementById('auth-form-container');
const footerEl= document.getElementById('auth-footer');

function openAuth(mode = 'login') {
  authMode = mode;
  titleEl.textContent = mode === 'login' ? 'Welcome Back' : 'Create Account';
  formEl.innerHTML = mode === 'login' ? loginFormHtml() : registerFormHtml();
  footerEl.innerHTML = mode === 'login'
    ? `No account? <a id="switch-auth">Register</a>`
    : `Have an account? <a id="switch-auth">Login</a>`;
  document.getElementById('switch-auth')?.addEventListener('click', () => openAuth(mode === 'login' ? 'register' : 'login'));
  overlay.classList.add('open');
  document.getElementById('auth-submit-btn')?.addEventListener('click', handleAuthSubmit);
}

function loginFormHtml() {
  return `
    <div class="form-group">
      <label>Email</label>
      <input class="input" id="auth-email" type="email" placeholder="you@example.com" />
    </div>
    <div class="form-group">
      <label>Password</label>
      <input class="input" id="auth-password" type="password" placeholder="••••••••" />
    </div>
    <div id="auth-error" class="form-error hidden"></div>
    <button class="btn btn-primary w-full mt-2" id="auth-submit-btn">Login</button>`;
}

function registerFormHtml() {
  return `
    <div class="form-group">
      <label>Name</label>
      <input class="input" id="auth-name" type="text" placeholder="Your name" />
    </div>
    <div class="form-group">
      <label>Email</label>
      <input class="input" id="auth-email" type="email" placeholder="you@example.com" />
    </div>
    <div class="form-group">
      <label>Password</label>
      <input class="input" id="auth-password" type="password" placeholder="Min 8 chars" />
    </div>
    <div id="auth-error" class="form-error hidden"></div>
    <button class="btn btn-primary w-full mt-2" id="auth-submit-btn">Create Account</button>`;
}

async function handleAuthSubmit() {
  const email    = document.getElementById('auth-email')?.value.trim();
  const password = document.getElementById('auth-password')?.value;
  const errEl    = document.getElementById('auth-error');
  const btn      = document.getElementById('auth-submit-btn');

  if (!email || !password) { errEl.textContent = 'Please fill all fields.'; errEl.classList.remove('hidden'); return; }

  btn.disabled = true; btn.textContent = 'Please wait…';
  try {
    if (authMode === 'login') {
      await Auth.login(email, password);
    } else {
      const name = document.getElementById('auth-name')?.value.trim();
      if (!name) { errEl.textContent = 'Name is required.'; errEl.classList.remove('hidden'); btn.disabled=false; btn.textContent='Create Account'; return; }
      await Auth.register(name, email, password);
    }
    overlay.classList.remove('open');
    renderNavbar();
    toast('Welcome! You are logged in. 🎬', 'success');
  } catch (e) {
    errEl.textContent = e.message;
    errEl.classList.remove('hidden');
    btn.disabled = false;
    btn.textContent = authMode === 'login' ? 'Login' : 'Create Account';
  }
}

document.getElementById('modal-close-btn').addEventListener('click', () => overlay.classList.remove('open'));
overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('open'); });

document.getElementById('hero-login-btn')?.addEventListener('click', () => openAuth('login'));
document.getElementById('login-btn')?.addEventListener('click', () => openAuth('login'));
document.getElementById('register-btn')?.addEventListener('click', () => openAuth('register'));

/* ── Movie Card HTML ────────────────────────────────────── */
function movieCardHtml(m) {
  const genres = (m.genres || []).map(g => `<span class="genre-tag">${g}</span>`).join('');
  return `
    <div class="card movie-card" onclick="window.location='/movie-detail.html?id=${m.id}'">
      <div class="poster-wrap">
        <img src="${m.poster_url || 'https://via.placeholder.com/300x450/13131e/555?text=No+Poster'}" 
             onerror="this.onerror=null;this.src='https://via.placeholder.com/300x450/13131e/555?text=No+Poster'"
             alt="${m.title}" loading="lazy" />
        <div class="badge-rating">${starRating(m.rating || 0)}</div>
        <div class="poster-overlay">
          <button class="btn btn-primary btn-sm">Book Now</button>
        </div>
        <button class="play-btn" aria-label="Play trailer">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
      <div class="card-body">
        <h3 style="margin-bottom:.4rem">${m.title}</h3>
        <div class="flex gap-1" style="margin-bottom:.5rem">
          <span class="text-muted" style="font-size:.8rem">⏱ ${m.duration_min} min</span>
          ${m.language ? `<span class="text-muted" style="font-size:.8rem">· ${m.language}</span>` : ''}
        </div>
        <div>${genres}</div>
      </div>
    </div>`;
}

/* ── Init ───────────────────────────────────────────────── */
async function init() {
  renderNavbar();

  // Expose openAuth globally for nav buttons injected dynamically
  window.openAuth = openAuth;

  // Genres dropdown
  try {
    const { genres } = await Movies.genres();
    const sel = document.getElementById('qs-genre');
    genres.forEach(g => { sel.innerHTML += `<option value="${g.name}">${g.name}</option>`; });
  } catch {}

  // Default date = today
  document.getElementById('qs-date').valueAsDate = new Date();

  // Load movies
  await loadMovies();

  // Quick search
  document.getElementById('qs-btn').addEventListener('click', () => {
    const params = { limit: 6 };
    const s = document.getElementById('qs-search').value;
    const g = document.getElementById('qs-genre').value;
    const d = document.getElementById('qs-date').value;
    if (s) params.search = s;
    if (g) params.genre  = g;
    if (d) params.date   = d;
    loadMovies(params);
  });

  document.querySelectorAll('.nav-links a').forEach(a => {
    a.addEventListener('click', () => {
      document.querySelectorAll('.nav-links a').forEach(x => x.classList.remove('active'));
      a.classList.add('active');
    });
  });
}

async function loadMovies(params = { limit: 6 }) {
  const grid = document.getElementById('movies-grid');
  grid.innerHTML = '<div class="loading-center"><div class="loader"></div></div>';
  try {
    const { movies } = await Movies.list(params);
    if (!movies.length) { grid.innerHTML = '<p class="text-muted text-center">No movies found.</p>'; return; }
    grid.innerHTML = movies.map(movieCardHtml).join('');
  } catch (e) {
    grid.innerHTML = `<p class="text-muted text-center">${e.message}</p>`;
  }
}

init();

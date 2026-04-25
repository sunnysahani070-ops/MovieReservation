'use strict';

const API_BASE = '/api';

function getToken() { return localStorage.getItem('token'); }
function setToken(t) { localStorage.setItem('token', t); }
function clearToken() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
function getUser() { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; }
function setUser(u) { localStorage.setItem('user', JSON.stringify(u)); }

async function apiFetch(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth || getToken()) headers['Authorization'] = `Bearer ${getToken()}`;

  const resp = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.message || 'Request failed');
  return data;
}

/* ── Auth ─────────────────────────────────────────────────── */
const Auth = {
  async register(name, email, password) {
    const d = await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } });
    setToken(d.token); setUser(d.user);
    return d;
  },
  async login(email, password) {
    const d = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
    setToken(d.token); setUser(d.user);
    return d;
  },
  logout() { clearToken(); window.location.href = '/'; },
  isLoggedIn() { return !!getToken(); },
};

/* ── Movies ───────────────────────────────────────────────── */
const Movies = {
  list: (params = {}) => apiFetch('/movies?' + new URLSearchParams(params)),
  get:  (id)          => apiFetch(`/movies/${id}`),
  genres: ()          => apiFetch('/movies/genres'),
  actors: ()          => apiFetch('/movies/actors'),
};

/* ── Schedules ────────────────────────────────────────────── */
const Schedules = {
  list:         (params = {}) => apiFetch('/schedules?' + new URLSearchParams(params)),
  availability: (id)          => apiFetch(`/schedules/${id}/availability`),
  theaters:     ()            => apiFetch('/schedules/theaters'),
};

/* ── Reservations ─────────────────────────────────────────── */
const Reservations = {
  create: (schedule_id, seat_ids) =>
    apiFetch('/reservations', { method: 'POST', body: { schedule_id, seat_ids }, auth: true }),
  my:   () => apiFetch('/reservations/my', { auth: true }),
  get:  (id) => apiFetch(`/reservations/${id}`, { auth: true }),
  cancel: (id) => apiFetch(`/reservations/${id}/cancel`, { method: 'POST', auth: true }),
};

/* ── UI Helpers ───────────────────────────────────────────── */
function toast(msg, type = 'info', duration = 3500) {
  let tc = document.getElementById('toast-container');
  if (!tc) {
    tc = document.createElement('div');
    tc.id = 'toast-container';
    tc.className = 'toast-container';
    document.body.appendChild(tc);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  tc.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

function formatDate(dt) {
  return new Date(dt).toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
}
function formatTime(dt) {
  return new Date(dt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
}
function formatPrice(n) { return '$' + parseFloat(n).toFixed(2); }

function starRating(r) {
  return `⭐ ${parseFloat(r).toFixed(1)}`;
}

/* ── Navbar ───────────────────────────────────────────────── */
function renderNavbar() {
  const user = getUser();
  const authHtml = user
    ? `<div class="nav-user">
         <div class="avatar">${user.name[0].toUpperCase()}</div>
         <span>${user.name}</span>
       </div>
       <a href="/profile.html" class="btn btn-outline btn-sm">My Tickets</a>
       <button class="btn btn-outline btn-sm" onclick="Auth.logout()">Logout</button>`
    : `<button class="btn btn-outline btn-sm" id="login-btn">Login</button>
       <button class="btn btn-primary btn-sm" id="register-btn">Sign Up</button>`;

  document.getElementById('nav-auth').innerHTML = authHtml;
}

window.Auth = Auth;
window.Movies = Movies;
window.Schedules = Schedules;
window.Reservations = Reservations;
window.toast = toast;
window.formatDate = formatDate;
window.formatTime = formatTime;
window.formatPrice = formatPrice;
window.starRating = starRating;
window.renderNavbar = renderNavbar;
window.getUser = getUser;

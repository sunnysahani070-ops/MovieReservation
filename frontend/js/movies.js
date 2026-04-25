'use strict';

let currentPage = 1;
let currentParams = {};

function movieCardHtml(m) {
  const genres = (m.genres || []).map(g => `<span class="genre-tag">${g}</span>`).join('');
  return `
    <div class="card movie-card" onclick="window.location='/movie-detail.html?id=${m.id}'">
      <div class="poster-wrap">
        <img src="${m.poster_url || 'https://via.placeholder.com/300x450/13131e/555?text=No+Poster'}" 
             onerror="this.onerror=null;this.src='https://via.placeholder.com/300x450/13131e/555?text=No+Poster'"
             alt="${m.title}" loading="lazy" />
        <div class="badge-rating">${starRating(m.rating || 0)}</div>
        <div class="poster-overlay"><button class="btn btn-primary btn-sm">Book Now</button></div>
      </div>
      <div class="card-body">
        <h3 style="margin-bottom:.4rem">${m.title}</h3>
        <div class="flex gap-1" style="margin-bottom:.5rem">
          <span class="text-muted" style="font-size:.8rem">⏱ ${m.duration_min} min</span>
        </div>
        <div>${genres}</div>
      </div>
    </div>`;
}

async function loadMovies(params = {}, page = 1) {
  const grid = document.getElementById('movies-grid');
  grid.innerHTML = '<div class="loading-center"><div class="loader"></div></div>';

  const query = { ...params, page, limit: 12 };
  try {
    const { movies, total, limit } = await Movies.list(query);
    currentParams = params;
    currentPage   = page;

    grid.innerHTML = movies.length
      ? movies.map(movieCardHtml).join('')
      : '<p class="text-muted text-center" style="grid-column:1/-1">No movies found.</p>';

    renderPagination(total, limit, page);
  } catch (e) {
    grid.innerHTML = `<p class="text-muted text-center" style="grid-column:1/-1">${e.message}</p>`;
  }
}

function renderPagination(total, limit, page) {
  const pages = Math.ceil(total / limit);
  const el = document.getElementById('pagination');
  if (pages <= 1) { el.innerHTML = ''; return; }
  let html = '';
  for (let i = 1; i <= pages; i++) {
    html += `<button class="btn ${i === page ? 'btn-primary' : 'btn-outline'} btn-sm" data-page="${i}">${i}</button>`;
  }
  el.innerHTML = html;
  el.querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => loadMovies(currentParams, parseInt(b.dataset.page)));
  });
}

function getFilters() {
  const p = {};
  const s = document.getElementById('f-search').value.trim();
  const g = document.getElementById('f-genre').value;
  const a = document.getElementById('f-actor').value.trim();
  const d = document.getElementById('f-date').value;
  if (s) p.search = s;
  if (g) p.genre  = g;
  if (a) p.actor  = a;
  if (d) p.date   = d;
  return p;
}

async function init() {
  renderNavbar();

  // Genres dropdown + chips
  try {
    const { genres } = await Movies.genres();
    const sel   = document.getElementById('f-genre');
    const chips = document.getElementById('genre-chips');
    genres.forEach(g => {
      sel.innerHTML += `<option value="${g.name}">${g.name}</option>`;
      const chip = document.createElement('button');
      chip.className = 'filter-chip';
      chip.textContent = g.name;
      chip.addEventListener('click', () => {
        chip.classList.toggle('active');
        document.getElementById('f-genre').value = chip.classList.contains('active') ? g.name : '';
        loadMovies(getFilters());
      });
      chips.appendChild(chip);
    });
  } catch {}

  document.getElementById('f-btn').addEventListener('click', () => loadMovies(getFilters()));
  document.getElementById('f-clear').addEventListener('click', () => {
    document.getElementById('f-search').value = '';
    document.getElementById('f-genre').value  = '';
    document.getElementById('f-actor').value  = '';
    document.getElementById('f-date').value   = '';
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    loadMovies();
  });

  loadMovies();
}

init();

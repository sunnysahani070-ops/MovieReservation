'use strict';

const id = new URLSearchParams(location.search).get('id');
if (!id) location.href = '/movies.html';

let selectedScheduleId = null;

async function init() {
  renderNavbar();
  try {
    const { movie } = await Movies.get(id);
    renderHero(movie);
    renderDetail(movie);
    await loadSchedules(movie);
  } catch (e) {
    document.getElementById('detail-hero').innerHTML = `<div class="container" style="padding-top:6rem"><p class="text-muted">${e.message}</p></div>`;
  }
}

function renderHero(m) {
  document.title = `${m.title} — CineBook`;
  document.getElementById('page-desc').content = m.description?.slice(0, 160);
  const genres = (m.genres || []).map(g => `<span class="detail-chip">${g.name || g}</span>`).join('');
  document.getElementById('detail-hero').innerHTML = `
    <div class="detail-hero">
      <div class="detail-hero-bg" style="background-image:url('${m.poster_url}')"></div>
      <div class="container" style="width:100%">
        <div class="detail-hero-content">
          <img class="detail-poster" src="${m.poster_url}" 
               onerror="this.onerror=null;this.src='https://via.placeholder.com/300x450/13131e/555?text=No+Poster'"
               alt="${m.title}" />
          <div class="detail-meta">
            <h1>${m.title}</h1>
            <div class="detail-chips">
              ${genres}
              <span class="detail-chip">⏱ ${m.duration_min} min</span>
              <span class="detail-chip">${m.language || 'English'}</span>
            </div>
            ${m.rating ? `<div class="rating-badge">⭐ ${parseFloat(m.rating).toFixed(1)} / 10</div>` : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function renderDetail(m) {
  document.getElementById('movie-desc').textContent = m.description || 'No description available.';
  const cast = document.getElementById('cast-list');
  if (m.actors?.length) {
    cast.innerHTML = m.actors.map(a => `
      <div style="text-align:center">
        <div style="width:56px;height:56px;border-radius:50%;background:var(--surface);display:flex;align-items:center;justify-content:center;font-size:1.3rem;margin:0 auto .4rem">🎭</div>
        <p style="font-size:.78rem;color:var(--text-muted)">${a.name || a}</p>
      </div>`).join('');
  } else {
    cast.innerHTML = '<p class="text-muted">No cast info.</p>';
  }
}

async function loadSchedules(movie) {
  const { schedules } = await Schedules.list({ movie_id: movie.id });

  if (!schedules.length) {
    document.getElementById('schedule-grid').innerHTML = '<p class="text-muted">No upcoming showtimes.</p>';
    return;
  }

  // Group by date
  const byDate = {};
  schedules.forEach(s => {
    const d = s.start_time.slice(0, 10);
    (byDate[d] = byDate[d] || []).push(s);
  });

  const dates = Object.keys(byDate).sort();
  const tabsEl = document.getElementById('date-tabs');
  dates.forEach((d, i) => {
    const btn = document.createElement('button');
    btn.className = `filter-chip${i === 0 ? ' active' : ''}`;
    btn.textContent = formatDate(d + 'T12:00:00');
    btn.dataset.date = d;
    btn.addEventListener('click', () => {
      document.querySelectorAll('#date-tabs .filter-chip').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      renderScheduleCards(byDate[d]);
    });
    tabsEl.appendChild(btn);
  });

  renderScheduleCards(byDate[dates[0]]);
}

function renderScheduleCards(list) {
  const grid = document.getElementById('schedule-grid');
  grid.innerHTML = list.map(s => `
    <div class="schedule-card${selectedScheduleId === s.id ? ' selected' : ''}" data-id="${s.id}" data-price="${s.price}">
      <div class="time">${formatTime(s.start_time)}</div>
      <div class="theater">${s.theater_name}</div>
      <div class="price">${formatPrice(s.price)} / seat</div>
    </div>`).join('');

  grid.querySelectorAll('.schedule-card').forEach(card => {
    card.addEventListener('click', () => {
      grid.querySelectorAll('.schedule-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedScheduleId = parseInt(card.dataset.id);
      updateSide(card);
    });
  });
}

function updateSide(card) {
  const id = card.dataset.id;
  const price = parseFloat(card.dataset.price);
  document.getElementById('booking-side').innerHTML = `
    <h3>Your Selection</h3>
    <div class="divider"></div>
    <div class="summary-row"><span class="label">Time</span><span>${card.querySelector('.time').textContent}</span></div>
    <div class="summary-row"><span class="label">Theater</span><span>${card.querySelector('.theater').textContent}</span></div>
    <div class="summary-row"><span class="label">Base price</span><span class="text-gold">${formatPrice(price)}/seat</span></div>
    <div class="divider"></div>
    <a href="/seat-map.html?schedule=${id}" class="btn btn-primary w-full" style="margin-top:.75rem;justify-content:center">
      Choose Seats →
    </a>`;
}

init();

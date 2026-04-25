'use strict';

async function init() {
  renderNavbar();

  if (!Auth.isLoggedIn()) {
    document.getElementById('reservations-list').innerHTML =
      '<p class="text-muted text-center">Please <a href="/" class="text-accent">log in</a> to view your tickets.</p>';
    return;
  }

  const user = getUser();
  if (user) document.getElementById('user-greeting').textContent = `Welcome, ${user.name}`;

  try {
    const { reservations } = await Reservations.my();
    renderReservations(reservations);
  } catch (e) {
    document.getElementById('reservations-list').innerHTML = `<p class="text-muted text-center">${e.message}</p>`;
  }
}

function renderReservations(list) {
  const el = document.getElementById('reservations-list');
  if (!list.length) {
    el.innerHTML = `
      <div class="text-center" style="padding:4rem 0">
        <p style="font-size:3rem;margin-bottom:1rem">🎟️</p>
        <h3 style="margin-bottom:.5rem">No tickets yet</h3>
        <p class="text-muted mb-2">Browse movies and book your first ticket!</p>
        <a href="/movies.html" class="btn btn-primary">Browse Movies</a>
      </div>`;
    return;
  }

  el.innerHTML = list.map(r => reservationCardHtml(r)).join('');
  el.querySelectorAll('[data-cancel]').forEach(btn => {
    btn.addEventListener('click', () => cancelReservation(btn.dataset.cancel, btn));
  });
}

function reservationCardHtml(r) {
  const seats = (r.seats || []).map(s => `${s.row_label}${s.seat_number}`).join(', ');
  const statusClass = r.status;
  const statusIcon  = r.status === 'paid' ? '✅' : r.status === 'pending' ? '⏳' : '❌';

  return `
    <div class="card" style="margin-bottom:1rem">
      <div class="card-body reservation-card">
        <img class="res-poster"
             src="${r.poster_url || 'https://via.placeholder.com/80x112/13131e/555?text=🎬'}"
             onerror="this.onerror=null;this.src='https://via.placeholder.com/80x112/13131e/555?text=🎬'"
             alt="${r.movie_title}" />
        <div>
          <h3 style="margin-bottom:.35rem">${r.movie_title}</h3>
          <p class="text-muted" style="font-size:.85rem;margin-bottom:.25rem">
            📅 ${formatDate(r.start_time)} at ${formatTime(r.start_time)}
          </p>
          <p class="text-muted" style="font-size:.85rem;margin-bottom:.25rem">
            🎭 ${r.theater_name}
          </p>
          <p class="text-muted" style="font-size:.85rem">
            💺 Seats: ${seats || '—'}
          </p>
        </div>
        <div style="text-align:right">
          <div class="status-badge ${statusClass}" style="margin-bottom:.5rem">
            ${statusIcon} ${r.status.toUpperCase()}
          </div>
          <p class="text-gold" style="font-weight:700;font-size:1.1rem">${formatPrice(r.total_price)}</p>
          ${r.status !== 'cancelled'
            ? `<button class="btn btn-outline btn-sm mt-1" data-cancel="${r.id}">Cancel</button>`
            : ''}
        </div>
      </div>
    </div>`;
}

async function cancelReservation(id, btn) {
  if (!confirm('Are you sure you want to cancel this reservation?')) return;
  btn.disabled = true; btn.textContent = 'Cancelling…';
  try {
    await Reservations.cancel(id);
    toast('Reservation cancelled.', 'success');
    const { reservations } = await Reservations.my();
    renderReservations(reservations);
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false; btn.textContent = 'Cancel';
  }
}

init();

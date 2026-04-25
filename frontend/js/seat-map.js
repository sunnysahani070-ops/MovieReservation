'use strict';

const scheduleId = new URLSearchParams(location.search).get('schedule');
if (!scheduleId) location.href = '/movies.html';

const MAX_SEATS = 8;
const selectedIds = new Set();
let scheduleData = null;
let basePrice    = 0;

const MULTIPLIERS = { standard: 1, premium: 1.25, vip: 1.5 };

async function init() {
  renderNavbar();
  if (!Auth.isLoggedIn()) {
    toast('Please log in to book seats.', 'error');
    setTimeout(() => location.href = '/', 1500);
    return;
  }

  try {
    const data = await Schedules.availability(scheduleId);
    scheduleData = data;
    basePrice    = parseFloat(data.schedule.price);
    renderShowInfo(data.schedule);
    renderSeatMap(data.seatMap);
  } catch (e) {
    document.getElementById('seat-map').innerHTML = `<p class="text-muted">${e.message}</p>`;
  }

  document.getElementById('proceed-btn').addEventListener('click', proceedToPayment);
}

function renderShowInfo(s) {
  document.getElementById('show-info').innerHTML = `
    <div class="card-body" style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-md)">
      <div class="flex gap-3" style="align-items:center;flex-wrap:wrap">
        <div>
          <p class="text-muted" style="font-size:.78rem;text-transform:uppercase;letter-spacing:.05em">Movie</p>
          <p style="font-weight:700">${s.movie_title || '—'}</p>
        </div>
        <div>
          <p class="text-muted" style="font-size:.78rem;text-transform:uppercase;letter-spacing:.05em">Date & Time</p>
          <p style="font-weight:700">${formatDate(s.start_time)}, ${formatTime(s.start_time)}</p>
        </div>
        <div>
          <p class="text-muted" style="font-size:.78rem;text-transform:uppercase;letter-spacing:.05em">Theater</p>
          <p style="font-weight:700">${s.theater_name || '—'}</p>
        </div>
        <div>
          <p class="text-muted" style="font-size:.78rem;text-transform:uppercase;letter-spacing:.05em">Base Price</p>
          <p style="font-weight:700;color:var(--gold)">${formatPrice(s.price)} / seat</p>
        </div>
      </div>
    </div>`;
}

function renderSeatMap(seats) {
  // Group by row
  const rows = {};
  seats.forEach(s => { (rows[s.row_label] = rows[s.row_label] || []).push(s); });

  const mapEl = document.getElementById('seat-map');
  mapEl.innerHTML = Object.keys(rows).sort().map(row => {
    const rowSeats = rows[row].sort((a,b) => a.seat_number - b.seat_number);
    const seatsHtml = rowSeats.map(s => {
      const cls = [
        'seat', s.seat_type,
        s.is_booked ? 'booked' : '',
      ].filter(Boolean).join(' ');
      const title = `${s.row_label}${s.seat_number} — ${s.seat_type}${s.is_booked ? ' (booked)' : ''}`;
      return `<div class="${cls}" id="seat-${s.id}" data-id="${s.id}" data-type="${s.seat_type}" title="${title}"
                   ${s.is_booked ? '' : 'onclick="toggleSeat(this)"'}
              >${s.seat_number}</div>`;
    }).join('');
    return `<div class="seat-row"><span class="row-label">${row}</span><div class="seats-in-row">${seatsHtml}</div></div>`;
  }).join('');
}

function toggleSeat(el) {
  const seatId = parseInt(el.dataset.id);
  if (selectedIds.has(seatId)) {
    selectedIds.delete(seatId);
    el.classList.remove('selected');
  } else {
    if (selectedIds.size >= MAX_SEATS) {
      toast(`Max ${MAX_SEATS} seats per booking.`, 'error'); return;
    }
    selectedIds.add(seatId);
    el.classList.add('selected');
  }
  updateSummary();
}

function updateSummary() {
  const listEl  = document.getElementById('selected-list');
  const priceEl = document.getElementById('total-price');
  const procBtn = document.getElementById('proceed-btn');

  if (!selectedIds.size) {
    listEl.innerHTML = '<p class="text-muted" style="font-size:.85rem">No seats selected.</p>';
    priceEl.textContent = '$0.00';
    procBtn.disabled = true;
    return;
  }

  let total = 0;
  const items = [];
  selectedIds.forEach(sid => {
    const el = document.getElementById(`seat-${sid}`);
    const type = el.dataset.type;
    const price = basePrice * MULTIPLIERS[type];
    total += price;
    // Extract row label from title attr
    const rowSeat = el.title.split(' —')[0];
    items.push(`<div class="summary-row"><span>${rowSeat} <span class="genre-tag">${type}</span></span><span>${formatPrice(price)}</span></div>`);
  });

  listEl.innerHTML = items.join('');
  priceEl.textContent = formatPrice(total);
  procBtn.disabled = false;
}

async function proceedToPayment() {
  if (!selectedIds.size) return;

  const btn = document.getElementById('proceed-btn');
  btn.disabled = true; btn.textContent = 'Creating reservation…';

  try {
    const { reservation, clientSecret } = await Reservations.create(
      parseInt(scheduleId), [...selectedIds]
    );

    // Store in sessionStorage for confirm page
    sessionStorage.setItem('reservation', JSON.stringify({ ...reservation, clientSecret }));
    location.href = '/confirm.html';
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false; btn.textContent = 'Proceed to Payment →';
  }
}

window.toggleSeat = toggleSeat;
init();

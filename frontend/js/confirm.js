'use strict';

async function init() {
  renderNavbar();

  const raw = sessionStorage.getItem('reservation');
  if (!raw) { location.href = '/movies.html'; return; }

  const reservation = JSON.parse(raw);

  // Fetch full reservation detail
  let detail;
  try {
    const data = await Reservations.get(reservation.id);
    detail = data.reservation;
  } catch {
    detail = reservation;
  }

  renderConfirm(detail, reservation.clientSecret);
}

function renderConfirm(r, clientSecret) {
  const seats = (r.seats || []).map(s => `${s.row_label}${s.seat_number} (${s.seat_type})`).join(', ');

  const paymentSection = clientSecret
    ? `<div class="form-group mt-2">
         <label>Card Details</label>
         <div id="stripe-element-container"></div>
         <div id="payment-message"></div>
       </div>
       <button class="btn btn-gold w-full mt-2" id="pay-btn">Pay ${formatPrice(r.total_price)} →</button>`
    : `<div style="background:rgba(46,196,182,.1);border:1px solid rgba(46,196,182,.3);padding:1rem;border-radius:var(--radius-sm);margin-top:1rem">
         <p style="color:var(--success);font-weight:600">💳 Stripe not configured</p>
         <p style="font-size:.85rem;color:var(--text-muted);margin-top:.4rem">
           Your reservation (#${r.id}) is saved as <strong>pending</strong>.
           Add your Stripe keys in <code>.env</code> to enable real payments.
         </p>
         <a href="/profile.html" class="btn btn-primary mt-2">View My Reservations</a>
       </div>`;

  document.getElementById('confirm-content').innerHTML = `
    <div class="card" style="padding:1.5rem;margin-bottom:1.5rem">
      <h3 style="margin-bottom:1rem">Booking Summary</h3>
      <div class="summary-row"><span class="label">Reservation #</span><span>${r.id}</span></div>
      <div class="summary-row"><span class="label">Movie</span><span style="font-weight:600">${r.movie_title || '—'}</span></div>
      <div class="summary-row"><span class="label">Date & Time</span><span>${r.start_time ? formatDate(r.start_time) + ', ' + formatTime(r.start_time) : '—'}</span></div>
      <div class="summary-row"><span class="label">Theater</span><span>${r.theater_name || '—'}</span></div>
      <div class="summary-row"><span class="label">Seats</span><span>${seats || '—'}</span></div>
      <div class="summary-row">
        <span class="label">Total</span>
        <span class="summary-total">${formatPrice(r.total_price)}</span>
      </div>
    </div>
    ${paymentSection}`;

  if (clientSecret) setupStripe(clientSecret, r);
}

function setupStripe(clientSecret, r) {
  const stripeKey = 'pk_test_your_publishable_key'; // replace with env-injected key if needed
  let stripe, elements, card;

  try {
    stripe   = Stripe(stripeKey);
    elements = stripe.elements();
    card     = elements.create('card', {
      style: {
        base: { color: '#f1f1f5', fontFamily: 'Inter, sans-serif', fontSize: '15px', '::placeholder': { color: '#55556a' } }
      }
    });
    card.mount('#stripe-element-container');
  } catch {
    document.getElementById('stripe-element-container').innerHTML =
      '<p class="text-muted" style="font-size:.85rem">⚠️ Stripe publishable key not configured.</p>';
    document.getElementById('pay-btn')?.remove();
    return;
  }

  document.getElementById('pay-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('pay-btn');
    btn.disabled = true; btn.textContent = 'Processing…';
    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card }
    });

    if (error) {
      document.getElementById('payment-message').textContent = error.message;
      btn.disabled = false; btn.textContent = `Pay ${formatPrice(r.total_price)} →`;
    } else if (paymentIntent.status === 'succeeded') {
      sessionStorage.removeItem('reservation');
      toast('Payment successful! 🎉', 'success');
      setTimeout(() => location.href = '/profile.html', 1500);
    }
  });
}

init();

/**
 * payment.html controller — the manual UPI fallback.
 *
 * Reached as payment.html?ref=UBT-XXXXXX. Pulls the real amount from the API
 * instead of showing a hardcoded booking ID, and records a UTR claim that an
 * operator reconciles. It does not pretend a self-declared transfer is a
 * confirmed payment.
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var reference = new URLSearchParams(location.search).get('ref');

  var payBtn = $('payBtn');
  var popup = $('paymentPopup');
  var success = $('successPopup');
  var closeBtn = document.querySelector('.close');
  var paidBtn = $('paidBtn');
  var amountLine = document.querySelector('.container p');

  var booking = null;

  init();

  async function init() {
    if (!reference) {
      if (amountLine) amountLine.textContent = 'No booking reference supplied. Start from the booking form.';
      if (payBtn) payBtn.disabled = true;
      return;
    }

    try {
      var res = await fetch('/api/bookings/' + encodeURIComponent(reference));
      if (!res.ok) throw new Error('not found');
      booking = await res.json();
    } catch (err) {
      if (amountLine) amountLine.textContent = 'We could not find booking ' + reference + '.';
      if (payBtn) payBtn.disabled = true;
      return;
    }

    if (booking.status === 'paid') {
      if (amountLine) amountLine.textContent = 'This booking is already paid.';
      if (payBtn) payBtn.disabled = true;
      return;
    }

    if (amountLine) {
      amountLine.textContent =
        'Advance Payment — ₹' +
        Math.round(booking.advanceAmount / 100).toLocaleString('en-IN') +
        ' for ' + booking.packageName + ' (' + reference + ')';
    }
  }

  if (payBtn) payBtn.onclick = function () { popup.style.display = 'block'; };
  if (closeBtn) closeBtn.onclick = function () { popup.style.display = 'none'; };

  window.onclick = function (e) {
    if (e.target === popup) popup.style.display = 'none';
  };

  if (paidBtn) {
    paidBtn.onclick = async function () {
      var utr = prompt('Enter the UPI reference / UTR number shown in your payment app:');
      if (!utr) return;

      paidBtn.disabled = true;
      try {
        var res = await fetch('/api/payments/upi-claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: reference, utr: utr.trim() }),
        });
        var data = await res.json();

        if (!res.ok) {
          alert(data.message || 'We could not record that. Please check the UTR and try again.');
          paidBtn.disabled = false;
          return;
        }

        popup.style.display = 'none';
        setTimeout(function () {
          var heading = success.querySelector('h2');
          var sub = success.querySelectorAll('p')[0];
          var idLine = success.querySelector('h3');
          if (heading) heading.textContent = 'Payment Received — Verifying';
          if (sub) sub.textContent = data.message;
          if (idLine) idLine.textContent = 'Booking ID : ' + data.reference;
          success.style.display = 'block';
        }, 400);
      } catch (err) {
        alert('Network error. Please try again.');
        paidBtn.disabled = false;
      }
    };
  }

  window.closeSuccess = function () {
    success.style.display = 'none';
    location.href = '/index.html';
  };
})();

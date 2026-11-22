/**
 * Wild & Wander — booking page controller.
 *
 * Replaces the inline <script> in index.html. Same DOM, same class names,
 * same CSS. Differences:
 *   - packages come from GET /api/packages instead of a hardcoded array
 *   - submitting creates a real booking + payment order on the server
 *   - card data is collected by Razorpay's hosted checkout, never by us
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var rupeeFromPaise = function (p) { return '₹' + Math.round(p / 100).toLocaleString('en-IN'); };
  var rupee = function (n) { return '₹' + n.toLocaleString('en-IN'); };

  var packages = [];
  var advanceRate = 0.25;

  var grid = $('pkgGrid');
  var select = $('packageSelect');
  var form = $('bookingForm');
  var submitBtn = $('submitBtn');
  var spinner = $('spinner');
  var submitLabel = $('submitLabel');
  var confirmBox = $('confirmBox');
  var travelersInput = $('travelers');

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  init();

  async function init() {
    var dateInput = $('travelDate');
    if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];

    wireNav();

    try {
      var res = await fetch('/api/packages');
      if (!res.ok) throw new Error('bad status ' + res.status);
      var data = await res.json();
      packages = data.packages || [];
      advanceRate = data.advanceRate || 0.25;
    } catch (err) {
      console.error('Could not load packages from the API.', err);
      showFormError('We could not load our trip packages. Please refresh the page.');
      return;
    }

    renderPackages();
    if (packages.length) selectPackage(packages[0].id, false);

    if (travelersInput) travelersInput.addEventListener('input', updateSummary);
    if (select) select.addEventListener('change', function () {
      highlightCard(select.value);
      updateSummary();
    });
    if (form) form.addEventListener('submit', handleSubmit);

    var again = $('newBookingBtn');
    if (again) again.addEventListener('click', resetForm);
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */
  function renderPackages() {
    if (!grid || !select) return;
    grid.innerHTML = '';
    select.innerHTML = '';

    packages.forEach(function (pkg) {
      var card = document.createElement('article');
      card.className = 'pkg-card';
      card.setAttribute('data-id', pkg.id);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-pressed', 'false');
      card.innerHTML =
        '<div class="pkg-icon">' + pkg.icon + '</div>' +
        '<h3></h3>' +
        '<div class="pkg-meta">' +
          '<span class="chip"></span><span class="chip"></span>' +
        '</div>' +
        '<p></p>' +
        '<div class="pkg-footer">' +
          '<div class="pkg-price">' + rupee(pkg.price) + '<span>per person</span></div>' +
          '<button type="button" class="pkg-select-btn">Select</button>' +
        '</div>';

      // textContent, not innerHTML, for anything that could ever be user data
      card.querySelector('h3').textContent = pkg.name;
      var chips = card.querySelectorAll('.chip');
      chips[0].textContent = pkg.duration;
      chips[1].textContent = pkg.elevation;
      card.querySelector('p').textContent = pkg.desc;

      var choose = function () { selectPackage(pkg.id, true); };
      card.addEventListener('click', choose);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); }
      });
      grid.appendChild(card);

      var opt = document.createElement('option');
      opt.value = pkg.id;
      opt.textContent = pkg.name + ' — ' + rupee(pkg.price) + ' / person';
      select.appendChild(opt);
    });
  }

  function highlightCard(id) {
    document.querySelectorAll('.pkg-card').forEach(function (c) {
      var active = c.getAttribute('data-id') === id;
      c.classList.toggle('selected', active);
      c.setAttribute('aria-pressed', String(active));
    });
  }

  function selectPackage(id, scroll) {
    highlightCard(id);
    if (select) select.value = id;
    updateSummary();
    if (scroll) {
      var book = $('book');
      if (book) book.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function currentPackage() {
    var id = select ? select.value : null;
    return packages.filter(function (p) { return p.id === id; })[0] || packages[0];
  }

  function updateSummary() {
    var pkg = currentPackage();
    if (!pkg) return;
    var travelers = Math.max(1, parseInt(travelersInput && travelersInput.value, 10) || 1);
    var total = pkg.price * travelers;
    var advance = Math.round(total * advanceRate);

    setText('sumPackage', pkg.name);
    setText('sumDuration', pkg.duration);
    setText('sumTravelers', travelers);
    setText('sumPerPerson', rupee(pkg.price));
    setText('sumTotal', rupee(advance));
  }

  function setText(id, value) {
    var el = $(id);
    if (el) el.textContent = value;
  }

  /* ------------------------------------------------------------------ */
  /* Validation (mirrors the server's zod schema)                        */
  /* ------------------------------------------------------------------ */
  function setError(field, message) {
    var el = form.querySelector('[data-error-for="' + field + '"]');
    if (el) el.textContent = message || '';
  }

  function clearErrors() {
    form.querySelectorAll('.error-text').forEach(function (el) { el.textContent = ''; });
  }

  function validate(values) {
    var ok = true;
    clearErrors();

    if (values.fullName.length < 2) { setError('fullName', 'Please enter your full name.'); ok = false; }
    if (!/^[+\d][\d\s-]{7,14}$/.test(values.phone)) { setError('phone', 'Enter a valid phone number.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) { setError('email', 'Enter a valid email address.'); ok = false; }
    if (!values.travelDate) { setError('travelDate', 'Pick a start date.'); ok = false; }

    return ok;
  }

  function showFormError(message) {
    var el = form ? form.querySelector('[data-error-for="fullName"]') : null;
    if (el) el.textContent = message;
    else alert(message);
  }

  /* ------------------------------------------------------------------ */
  /* Submit -> create booking -> pay -> verify                           */
  /* ------------------------------------------------------------------ */
  async function handleSubmit(e) {
    e.preventDefault();

    var values = {
      fullName: ($('fullName') || {}).value ? $('fullName').value.trim() : '',
      email: ($('email') || {}).value ? $('email').value.trim() : '',
      phone: ($('phone') || {}).value ? $('phone').value.trim() : '',
      travelers: parseInt(travelersInput.value, 10) || 1,
      travelDate: ($('travelDate') || {}).value || '',
      requests: ($('requests') || {}).value ? $('requests').value.trim() : '',
      packageId: select.value,
    };

    if (!validate(values)) return;

    setBusy(true, 'Creating your booking…');

    var session;
    try {
      var res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      session = await res.json();

      if (!res.ok) {
        if (session.fields) {
          Object.keys(session.fields).forEach(function (k) { setError(k, session.fields[k]); });
        } else {
          showFormError(session.message || 'We could not start your booking. Please try again.');
        }
        setBusy(false);
        return;
      }
    } catch (err) {
      console.error(err);
      showFormError('Network error — please check your connection and try again.');
      setBusy(false);
      return;
    }

    setBusy(true, 'Opening secure payment…');

    if (session.demoMode) {
      // No gateway keys configured: simulate the customer paying.
      setTimeout(function () { verifyPayment({ razorpay_order_id: session.order.id }); }, 1200);
      return;
    }

    openRazorpay(session);
  }

  function openRazorpay(session) {
    if (typeof window.Razorpay === 'undefined') {
      showFormError('Payment library failed to load. Please refresh and try again.');
      setBusy(false);
      return;
    }

    var rzp = new window.Razorpay({
      key: session.razorpayKeyId,
      amount: session.order.amount,
      currency: session.order.currency,
      order_id: session.order.id,
      name: 'Wild & Wander',
      description: session.booking.packageName + ' · 25% advance',
      prefill: session.prefill,
      notes: { reference: session.reference },
      theme: { color: '#1E3428' },
      modal: {
        ondismiss: function () {
          setBusy(false);
          showFormError('Payment cancelled. Your booking reference ' + session.reference + ' is still held as pending.');
        },
      },
      handler: function (response) {
        setBusy(true, 'Confirming payment…');
        verifyPayment(response);
      },
    });

    rzp.on('payment.failed', function (response) {
      setBusy(false);
      showFormError((response.error && response.error.description) || 'Payment failed. Please try again.');
    });

    rzp.open();
  }

  async function verifyPayment(payload) {
    try {
      var res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      var data = await res.json();

      if (!res.ok || data.status !== 'paid') {
        setBusy(false);
        showFormError('We could not verify that payment. If money left your account, quote your reference and contact us.');
        return;
      }
      showConfirmation(data.reference);
    } catch (err) {
      console.error(err);
      setBusy(false);
      showFormError('We could not reach the server to confirm your payment. Please contact us before retrying.');
    }
  }

  function showConfirmation(reference) {
    setText('confirmRef', reference);
    if (form) form.style.display = 'none';
    if (confirmBox) confirmBox.classList.add('show');
    setBusy(false);
  }

  function resetForm() {
    if (!form) return;
    form.reset();
    form.style.display = 'block';
    if (confirmBox) confirmBox.classList.remove('show');
    clearErrors();
    if (packages.length) selectPackage(packages[0].id, false);
    updateSummary();
  }

  function setBusy(busy, label) {
    if (submitBtn) submitBtn.disabled = busy;
    if (spinner) spinner.classList.toggle('show', busy);
    if (submitLabel) {
      submitLabel.textContent = busy
        ? (label || 'Processing…')
        : 'Pay advance & confirm booking';
    }
  }

  /* ------------------------------------------------------------------ */
  function wireNav() {
    var navToggle = $('navToggle');
    var navLinks = $('navLinks');
    if (!navToggle || !navLinks) return;

    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();

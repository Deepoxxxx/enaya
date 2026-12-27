/* عناية — site JS. Plain JS, no build step, no dependencies.
   Booking form: validates, saves the request in the browser (localStorage),
   and shows a confirmation with a reference. Nothing is sent to a server yet. */
(function () {
  'use strict';

  var CFG = {
    phone: null,          // TODO: real hotline — leave null until the owner gives it
    whatsapp: null,       // TODO: real WhatsApp number
    email: null,          // TODO: real contact email
    bookingWhatsapp: '201008337284',   // owner sets later, international form e.g. '201012345678'
    bookingEmail: '',      // owner sets later, e.g. 'care@enaya.example'
    storageKey: 'enaya.bookings.v1',
    contactKey: 'enaya.messages.v1',
    cartKey: 'enaya.cart.v1',
    demoMode: true        // true = nothing leaves the browser
  };
  window.ENAYA_CONFIG = CFG;

  /* ---------- storage with a safe fallback ---------- */
  var mem = {};
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
      catch (e) { return mem[k] !== undefined ? mem[k] : d; }
    },
    set: function (k, v) {
      mem[k] = v;
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    }
  };
  window.ENAYA_STORE = store;

  function el(sel, root) { return (root || document).querySelector(sel); }
  function els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = el('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.innerHTML = '<div></div>';
    t.firstChild.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  window.enayaToast = toast;

  /* ---------- demo-only actions (phone / whatsapp not supplied yet) ---------- */
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-demo]');
    if (d) { e.preventDefault(); toast(d.getAttribute('data-demo') || 'هيتضاف قبل النشر'); }
  });

  /* ---------- mobile nav ---------- */
  var burger = el('.burger'), nav = el('.nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- helpers: digits, reference ---------- */
  function toLatinDigits(s) {
    return String(s).replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
                    .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); });
  }
  function phoneDigits(s) { return toLatinDigits(s).replace(/[^\d]/g, ''); }
  function validPhone(s) {
    var d = phoneDigits(s);
    if (d.length === 11 && /^01[0125]/.test(d)) return true;      // 010/011/012/015
    if (d.length === 12 && /^201[0125]/.test(d)) return true;     // +20 1x
    return false;
  }
  function makeRef() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var stamp = String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate());
    var rnd = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return 'ENY-' + stamp + '-' + rnd;
  }

  /* ---------- validation ---------- */
  var MSG = {
    name: 'محتاجين نعرف اسمك',
    phone: 'رقم الموبايل مش مكتمل',
    area: 'قولنا المنطقة عشان نعرف نوصلك',
    service: 'اختار الخدمة المطلوبة',
    consent: 'محتاجين موافقتك قبل ما نبعت',
    message: 'اكتب رسالتك'
  };

  function setError(field, msg) {
    var wrap = field.closest('.field') || field.parentNode;
    var box = wrap.querySelector('.err');
    if (msg) {
      field.setAttribute('aria-invalid', 'true');
      if (box) { box.textContent = msg; box.classList.add('show'); }
    } else {
      field.removeAttribute('aria-invalid');
      if (box) { box.classList.remove('show'); box.textContent = ''; }
    }
  }

  function validateBooking(form) {
    var errs = [];
    var name = form.elements['name'];
    var phone = form.elements['phone'];
    var area = form.elements['area'];
    var service = form.elements['service'];
    var consent = form.elements['consent'];

    if (!name.value.trim() || name.value.trim().length < 2) { setError(name, MSG.name); errs.push('name'); } else setError(name, '');
    if (!validPhone(phone.value)) { setError(phone, MSG.phone); errs.push('phone'); } else setError(phone, '');
    if (!area.value.trim() || area.value.trim().length < 3) { setError(area, MSG.area); errs.push('area'); } else setError(area, '');
    if (!service.value) { setError(service, MSG.service); errs.push('service'); } else setError(service, '');
    if (consent && !consent.checked) { setError(consent, MSG.consent); errs.push('consent'); } else if (consent) setError(consent, '');
    return errs;
  }

  /* ---------- booking: one text for WhatsApp / email / copy ---------- */
  function bookingText(record) {
    var lines = [
      'طلب زيارة — عناية',
      'رقم الطلب: ' + record.ref,
      'الاسم: ' + record.name,
      'الموبايل: ' + record.phone,
      'الخدمة: ' + record.service,
      'المنطقة: ' + record.area
    ];
    if (record.when) lines.push('الميعاد: ' + record.when);
    if (record.details) lines.push('تفاصيل: ' + record.details);
    if (record.note) lines.push('ملاحظات: ' + record.note);
    return lines.join('\n');
  }

  function addSendActions(ok, record) {
    if (!ok || ok.querySelector('[data-send-actions]')) return;
    var text = bookingText(record);
    var row = document.createElement('div');
    row.setAttribute('data-send-actions', '');
    row.style.cssText = 'display:flex;gap:9px;flex-wrap:wrap;margin:14px 0 4px';

    var wa = document.createElement('a');
    wa.className = 'btn btn--accent';
    wa.textContent = 'ابعت الطلب واتساب';
    wa.style.flex = '1 1 150px';
    var waNum = String(CFG.bookingWhatsapp || '').replace(/[^\d]/g, '');
    if (waNum) {
      wa.href = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(text);
      wa.target = '_blank';
      wa.rel = 'noopener';
    } else {
      wa.href = '#';
      wa.setAttribute('data-demo', 'رقم الواتساب بيتضاف قبل النشر');
    }
    row.appendChild(wa);

    var mail = document.createElement('a');
    mail.className = 'btn btn--ghost';
    mail.textContent = 'ابعت الطلب إيميل';
    mail.style.flex = '1 1 150px';
    mail.href = 'mailto:' + String(CFG.bookingEmail || '').replace(/\s+/g, '') +
      '?subject=' + encodeURIComponent('طلب زيارة — عناية ' + record.ref) +
      '&body=' + encodeURIComponent(text);
    row.appendChild(mail);

    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn--ghost';
    copy.textContent = 'انسخ التفاصيل';
    copy.style.flex = '1 1 130px';
    copy.addEventListener('click', function () {
      var done = function () { toast('اتنسخت — الصقها في أي مكان'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { toast('مقدرناش ننسخ، حدد النص بيدك'); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('مقدرناش ننسخ، حدد النص بيدك'); }
        document.body.removeChild(ta);
      }
    });
    row.appendChild(copy);

    var note = document.createElement('p');
    note.style.cssText = 'font-size:12px;color:var(--ink3);margin:2px 0 12px;line-height:1.6';
    note.textContent = 'الطلب متحفظ على الجهاز ده بس. ابعتهولنا عشان نوصل لك ونأكد الميعاد. الإيميل النهائي بيتحدد قبل النشر.';

    var again = ok.querySelector('[data-again]');
    if (again) {
      ok.insertBefore(row, again);
      ok.insertBefore(note, again);
    } else {
      ok.appendChild(row);
      ok.appendChild(note);
    }
  }

  /* ---------- booking form ---------- */
  els('form[data-booking]').forEach(function (form) {
    var ok = el('[data-confirm]', form.parentNode) || el('[data-confirm]', document);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = validateBooking(form);
      if (errs.length) {
        var first = form.elements[errs[0]];
        if (first && first.focus) first.focus();
        return;
      }
      var record = {
        ref: makeRef(),
        createdAt: new Date().toISOString(),
        service: form.elements['service'].value,
        name: form.elements['name'].value.trim(),
        phone: phoneDigits(form.elements['phone'].value),
        area: form.elements['area'].value.trim(),
        details: (form.elements['details'] || {}).value || '',
        when: (form.elements['when'] || {}).value || '',
        note: (form.elements['note'] || {}).value || '',
        source: form.getAttribute('data-booking') || '',
        stored: 'browser'
      };
      var list = store.get(CFG.storageKey, []);
      list.push(record);
      var persisted = store.set(CFG.storageKey, list);
      record.stored = persisted ? 'localStorage' : 'memory';

      form.hidden = true;
      if (ok) {
        ok.classList.add('show');
        var refEl = ok.querySelector('[data-ref]');
        if (refEl) refEl.textContent = record.ref;
        var phEl = ok.querySelector('[data-ref-phone]');
        if (phEl) phEl.textContent = record.phone;
        var svcEl = ok.querySelector('[data-ref-service]');
        if (svcEl) svcEl.textContent = record.service;
        addSendActions(ok, record);
        var hdr = document.querySelector('.hdr');
        var off = (hdr ? hdr.getBoundingClientRect().height : 0) + 14;
        window.scrollTo({ top: ok.getBoundingClientRect().top + window.pageYOffset - off, behavior: 'smooth' });
        var again = ok.querySelector('[data-again]');
        if (again) again.addEventListener('click', function () {
          ok.classList.remove('show'); form.hidden = false; form.reset(); form.scrollIntoView({ block: 'center' });
        }, { once: true });
      }
      document.dispatchEvent(new CustomEvent('enaya:booking', { detail: record }));
    });
  });

  /* ---------- contact form ---------- */
  els('form[data-contact]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements['name'], phone = form.elements['phone'], msg = form.elements['message'];
      var errs = [];
      if (!name.value.trim()) { setError(name, MSG.name); errs.push('name'); } else setError(name, '');
      if (!validPhone(phone.value)) { setError(phone, MSG.phone); errs.push('phone'); } else setError(phone, '');
      if (!msg.value.trim()) { setError(msg, MSG.message); errs.push('message'); } else setError(msg, '');
      if (errs.length) return;
      var rec = { ref: makeRef(), createdAt: new Date().toISOString(), name: name.value.trim(), phone: phoneDigits(phone.value), message: msg.value.trim() };
      var list = store.get(CFG.contactKey, []); list.push(rec); store.set(CFG.contactKey, list);
      var ok = el('[data-confirm]', form.parentNode);
      form.hidden = true;
      if (ok) { ok.classList.add('show'); var r = ok.querySelector('[data-ref]'); if (r) r.textContent = rec.ref; }
      document.dispatchEvent(new CustomEvent('enaya:message', { detail: rec }));
    });
  });

  /* ---------- cart ---------- */
  var cart = store.get(CFG.cartKey, []);
  function cartCount() { return cart.reduce(function (n, i) { return n + i.qty; }, 0); }
  function renderCart() {
    var bar = el('#cartbar');
    var n = cartCount();
    if (bar) {
      bar.classList.toggle('show', n > 0);
      var c = el('[data-cart-count]', bar); if (c) c.textContent = n;
    }
    store.set(CFG.cartKey, cart);
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault();
      var id = add.getAttribute('data-add');
      var name = add.getAttribute('data-name');
      var price = add.getAttribute('data-price');
      var found = cart.filter(function (i) { return i.id === id; })[0];
      if (found) found.qty += 1; else cart.push({ id: id, name: name, price: price, qty: 1 });
      renderCart();
      toast('اتضاف للسلة: ' + name);
      return;
    }
    var checkout = e.target.closest('[data-checkout]');
    if (checkout) {
      e.preventDefault();
      if (!cartCount()) { toast('السلة فاضية'); return; }
      toast('المتجر ديمو — مفيش دفع ومفيش طلب بيتبعت دلوقتي');
    }
  });
  renderCart();

  /* ---------- self test (used to prove the form works) ---------- */
  window.EnayaSelfTest = function () {
    var form = el('form[data-booking]');
    if (!form) return { ok: false, error: 'no booking form on this page' };
    var out = { page: location.pathname.split('/').pop() || 'index.html' };

    // 1) invalid submit must be rejected
    form.reset();
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    out.invalidRejected = !!el('.err.show');

    // 2) valid submit must save and confirm
    form.elements['name'].value = 'اختبار تلقائي';
    form.elements['phone'].value = '01012345678';
    form.elements['area'].value = 'مدينة نصر، القاهرة';
    if (form.elements['service']) form.elements['service'].value = form.elements['service'].options[1] ? form.elements['service'].options[1].value : 'تمريض منزلي';
    if (form.elements['details']) form.elements['details'].value = 'سن ٧٠، ضغط وسكر، محتاج متابعة';
    if (form.elements['consent']) form.elements['consent'].checked = true;
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    var box = el('[data-confirm]');
    var refEl = box && box.querySelector('[data-ref]');
    out.confirmShown = !!(box && box.classList.contains('show'));
    out.reference = refEl ? refEl.textContent : null;
    out.referenceValid = /^ENY-\d{6}-[A-Z0-9]{4}$/.test(out.reference || '');
    var saved = store.get(CFG.storageKey, []);
    out.savedCount = saved.length;
    out.savedRef = saved.length ? saved[saved.length - 1].ref : null;
    out.savedMatches = out.savedRef === out.reference;
    out.storage = (function () { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return 'localStorage'; } catch (e) { return 'memory-fallback'; } })();
    out.ok = out.invalidRejected && out.confirmShown && out.referenceValid && out.savedMatches;
    return out;
  };

  if (location.hash === '#selftest') {
    document.addEventListener('DOMContentLoaded', function () {
      var r = window.EnayaSelfTest();
      var pre = document.createElement('pre');
      pre.id = 'selftest-out';
      pre.style.cssText = 'position:fixed;inset-inline:0;top:0;background:#0F1B2A;color:#fff;padding:10px;font-size:12px;z-index:999;white-space:pre-wrap;direction:ltr;text-align:left';
      pre.textContent = 'SELFTEST ' + JSON.stringify(r);
      document.body.appendChild(pre);
      document.title = r.ok ? 'SELFTEST-PASS' : 'SELFTEST-FAIL';
    });
  }
})();

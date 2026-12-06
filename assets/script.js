/* Rasoi Waterfront — minimal interactions */
(function () {
  'use strict';

  // Current year in footer
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  // Kitchen hours — the top bar and the festive footer swap are both worked
  // out from UK time, so they are right whatever timezone the visitor is in.
  // Keep in sync with the footer hours, contact.html and christmas.html.
  (function () {
    // Weekly kitchen hours (end = last food orders), 0 = Sunday. 'HH:MM'. Empty = closed.
    const WEEK = {
      0: [['12:00', '15:00'], ['17:00', '21:00']],
      1: [],
      2: [['17:00', '21:00']],
      3: [['17:00', '21:00']],
      4: [['17:00', '21:00']],
      5: [['17:00', '22:00']],
      6: [['12:00', '15:00'], ['17:00', '22:00']]
    };

    // Christmas 2026: 14 Dec – 3 Jan. Normal hours come back on their own on 4 Jan.
    const FESTIVE_FROM = '2026-12-14';
    const FESTIVE_TO = '2027-01-03';
    const SPECIAL = {};
    const festiveDay = [['12:00', '15:00'], ['17:00', '22:00']];
    for (let d = 14; d <= 31; d++) SPECIAL['2026-12-' + d] = festiveDay;
    SPECIAL['2027-01-02'] = festiveDay;
    SPECIAL['2027-01-03'] = festiveDay;
    SPECIAL['2026-12-24'] = [['12:00', '22:00']]; // Christmas Eve
    SPECIAL['2026-12-25'] = [];                   // Christmas Day
    SPECIAL['2026-12-31'] = [['12:00', '22:00']]; // New Year's Eve
    SPECIAL['2027-01-01'] = [['17:00', '22:00']]; // New Year's Day

    // What the footer / contact page show between FESTIVE_FROM and FESTIVE_TO.
    const FESTIVE_ROWS = [
      ['Daily', '12–3pm · 5–10pm'],
      ['24 Dec', '12–10pm'],
      ['25 Dec', 'Closed'],
      ['31 Dec', '12–10pm'],
      ['1 Jan', '5–10pm']
    ];

    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const pad = n => String(n).padStart(2, '0');
    const fmt = t => {
      let [h, m] = t.split(':').map(Number);
      const ap = h >= 12 ? 'pm' : 'am';
      h = h % 12 || 12;
      return m ? h + ':' + pad(m) + ap : h + ap;
    };
    const toMins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const keyOf = date => date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate());

    // Current date/time in the UK
    const parts = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
    const today = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
    const todayKey = keyOf(today);
    const nowMins = +parts.hour * 60 + +parts.minute;
    const hoursFor = date => {
      const key = keyOf(date);
      return key in SPECIAL ? SPECIAL[key] : WEEK[date.getUTCDay()];
    };

    // Festive footer / contact page swap
    if (todayKey >= FESTIVE_FROM && todayKey <= FESTIVE_TO) {
      document.querySelectorAll('[data-kitchen-hours]').forEach(dl => {
        const box = dl.parentElement;
        const heading = box.querySelector('h4, .eyebrow');
        if (heading) heading.textContent = 'Festive kitchen hours';
        const h3 = box.querySelector('h3');
        if (h3) h3.textContent = 'Open over Christmas';
        dl.innerHTML = FESTIVE_ROWS.map(([d, t]) => '<dt>' + d + '</dt><dd>' + t + '</dd>').join('');
        const note = box.querySelector('.hours-note');
        if (note) note.innerHTML = '14 Dec – 3 Jan. Times shown are last food orders. Normal hours from 4 January. <a href="christmas.html">Festive menus</a>';
      });
    }

    // Top bar
    const openEl = document.querySelector('[data-open-today]');
    if (!openEl) return;
    const todays = hoursFor(today);
    const current = todays.find(([o, c]) => toMins(o) <= nowMins && nowMins < toMins(c));
    const nextToday = todays.find(([o]) => toMins(o) > nowMins);
    let text;
    if (current) {
      text = 'Kitchen open · Last orders ' + fmt(current[1]);
    } else if (nextToday) {
      text = 'Food today from ' + fmt(nextToday[0]) + ' · Last orders ' + fmt(nextToday[1]);
    } else {
      // Kitchen done for today — show the next day we serve food.
      for (let i = 1; i <= 14; i++) {
        const d = new Date(today.getTime() + i * 864e5);
        const h = hoursFor(d);
        if (!h.length) continue;
        const label = i === 1 ? 'tomorrow' : DAYS[d.getUTCDay()];
        text = (todays.length ? 'Kitchen closed' : 'Closed today') + ' · Food from ' + fmt(h[0][0]) + ' ' + label;
        break;
      }
    }
    if (text) openEl.textContent = text;
  })();

  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.classList.toggle('is-active', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    // close on link click (mobile) — but skip dropdown trigger anchors,
    // since those expand sub-menus rather than navigating away.
    nav.querySelectorAll('a').forEach(a => {
      const isDropdownTrigger = a.parentElement && a.parentElement.classList.contains('has-dropdown');
      if (isDropdownTrigger) return;
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.classList.remove('is-active');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // Sticky header shadow on scroll
  const header = document.getElementById('site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Dropdown toggle (works on desktop click + mobile tap, complements CSS :hover).
  // Closes on outside click, Escape, or when another dropdown opens.
  const dropdownItems = document.querySelectorAll('.has-dropdown');
  dropdownItems.forEach(item => {
    const trigger = item.querySelector(':scope > a');
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      // If the trigger is a real link (href != "#"), let mouse-only desktop hover handle it
      // and only intercept when nav is mobile-open OR on touch devices.
      const isMobile = window.matchMedia('(max-width: 960px)').matches;
      const isAnchor = (trigger.getAttribute('href') || '').replace(/^\s+|\s+$/g, '') === '#';
      if (isMobile || isAnchor) {
        e.preventDefault();
        const wasOpen = item.classList.contains('is-open');
        // Close any other open dropdowns first
        dropdownItems.forEach(o => { if (o !== item) o.classList.remove('is-open'); });
        item.classList.toggle('is-open', !wasOpen);
        trigger.setAttribute('aria-expanded', (!wasOpen).toString());
      }
    });
  });
  // Close all dropdowns on outside click or Escape
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown')) {
      dropdownItems.forEach(o => o.classList.remove('is-open'));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dropdownItems.forEach(o => o.classList.remove('is-open'));
  });

  // Date-scheduled content (YYYY-MM-DD, UK date; data-until is exclusive).
  // Panes with data-from / data-until only show in that window, as do smaller bits.
  // The live pane takes the id "lunch" so the tab and #lunch links still work.
  (() => {
    const scheduled = document.querySelectorAll('.menu-pane[data-from], .menu-pane[data-until]');
    const scheduledBits = document.querySelectorAll('[data-from]:not(.menu-pane), [data-until]:not(.menu-pane)');
    if (!scheduled.length && !scheduledBits.length) return;
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    const today = p.year + '-' + p.month + '-' + p.day;
    scheduled.forEach(pane => {
      const from = pane.dataset.from, until = pane.dataset.until;
      const live = (!from || today >= from) && (!until || today < until);
      if (!live) { pane.remove(); return; }
      if (pane.id !== 'lunch') {
        const old = document.getElementById('lunch');
        if (old) old.remove();
        pane.id = 'lunch';
      }
      const tab = document.querySelector('.menu-tab[data-target="lunch"]');
      if (tab && pane.dataset.tabLabel) tab.textContent = pane.dataset.tabLabel;
    });
    // Smaller bits (e.g. set menu line and SET MENU tags): ship hidden or
    // visible in the HTML for the current period, flip on the date.
    scheduledBits.forEach(el => {
      const from = el.dataset.from, until = el.dataset.until;
      const live = (!from || today >= from) && (!until || today < until);
      if (live) el.removeAttribute('hidden'); else el.remove();
    });
  })();

  // Menu page — tab switching
  const menuTabs = document.querySelectorAll('.menu-tab');
  const menuPanes = document.querySelectorAll('.menu-pane');
  if (menuTabs.length && menuPanes.length) {
    const activate = (target) => {
      menuTabs.forEach(b => {
        const on = b.dataset.target === target;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      menuPanes.forEach(p => {
        const on = p.id === target;
        p.classList.toggle('is-active', on);
        if (on) {
          p.removeAttribute('hidden');
        } else {
          p.setAttribute('hidden', '');
        }
      });
      // Smoothly bring the menu section into view (without jumping past header).
      if (window.scrollY > 200) {
        const sec = document.querySelector('.menu-section');
        if (sec) {
          const headerH = (document.getElementById('site-header') || {}).offsetHeight || 0;
          const tabsH = (document.querySelector('.menu-tabs') || {}).offsetHeight || 0;
          const y = sec.getBoundingClientRect().top + window.scrollY - headerH - tabsH - 16;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }
    };
    menuTabs.forEach(btn => {
      btn.addEventListener('click', () => activate(btn.dataset.target));
    });
    // Hash-link support — e.g. /menus.html#cocktails opens that pane.
    const fromHash = () => {
      const id = location.hash.replace('#', '');
      if (id && document.querySelector('.menu-pane#' + CSS.escape(id))) {
        activate(id);
        return true;
      }
      return false;
    };
    fromHash();
    // In-page links (e.g. the hero's "New Year's Eve menu" button) change the
    // hash without reloading, so switch panes on hashchange too.
    window.addEventListener('hashchange', fromHash);
  }

  // Christmas promo popup — once per browser session, skipped on the
  // Christmas page itself (nothing to promote to someone already there).
  const SESSION_KEY = 'rasoiPromoShown';
  if (!/christmas\.html/.test(location.pathname) && !sessionStorage.getItem(SESSION_KEY)) {
    const modal = document.createElement('div');
    modal.className = 'promo-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'promo-modal-title');
    modal.hidden = true;
    modal.innerHTML =
      '<div class="promo-modal__card">' +
        '<button type="button" class="promo-modal__close" aria-label="Close">&times;</button>' +
        '<div class="promo-modal__media" aria-hidden="true">' +
          '<img src="assets/images/christmas-team-hero.jpg" alt="" loading="lazy" />' +
        '</div>' +
        '<div class="promo-modal__body">' +
          '<p class="eyebrow">Christmas &amp; New Year 2026</p>' +
          '<h2 id="promo-modal-title">Christmas &amp; <em>New Year’s Eve.</em></h2>' +
          '<p>Join us this festive season for our Christmas and New Year’s Eve set menus, plus full opening times over the holidays.</p>' +
          '<div class="promo-modal__actions">' +
            '<a href="christmas.html" class="btn btn--christmas">Christmas menu</a>' +
            '<a href="christmas.html#nye-dinner" class="btn btn--outline">New Year’s Eve menu</a>' +
            '<button type="button" class="promo-modal__dismiss">No thanks</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    const card = modal.querySelector('.promo-modal__card');
    let lastFocused = null;

    const closeModal = () => {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeydown);
      setTimeout(() => { modal.hidden = true; }, 350);
      if (lastFocused) lastFocused.focus();
    };

    const onKeydown = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = card.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const openModal = () => {
      lastFocused = document.activeElement;
      modal.hidden = false;
      // Force reflow so the opening transition runs.
      void modal.offsetWidth;
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKeydown);
      const closeBtn = modal.querySelector('.promo-modal__close');
      if (closeBtn) closeBtn.focus();
      sessionStorage.setItem(SESSION_KEY, '1');
    };

    modal.querySelector('.promo-modal__close').addEventListener('click', closeModal);
    modal.querySelector('.promo-modal__dismiss').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    // Fires immediately (not after a delay) — a delay lets anyone who clicks
    // "Book" or "Order" right away leave the page before ever seeing this.
    openModal();
  }

  // Content is always visible. We reserve reveal animations for the manual
  // `.reveal` class only, avoiding flash-of-invisible-content on fast scroll.
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }
})();

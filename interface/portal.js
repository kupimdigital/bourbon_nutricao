(() => {
  const rail = document.querySelector('.portal-float');
  if (!rail) return;

  const actions = [...rail.querySelectorAll('.portal-action')];
  const pageLink = rail.querySelector('[data-portal-page]');


  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const file = location.protocol === 'file:';
  const origin = file ? '*' : location.origin;
  const params = new URLSearchParams(location.search);
  const inFrame = window.parent !== window && params.has('bourbon-frame');
  const other = pageLink?.dataset.portalPage;
  const home = other === 'cronograma' ? 'portfolio' : 'cronograma';
  let pointer = '';

  if (file && pageLink?.getAttribute('href') === '../') pageLink.href = '../index.html';

  // Keep the rail below real page headers and the current portfolio section title.
  // The opening slide has no top header: retain a comfortable, lower baseline.
  function positionRail() {
    const vh = Math.max(1, window.innerHeight);
    const mobile = matchMedia('(max-width: 640px)').matches;
    const isPortfolio = rail.dataset.portalLayout === 'portfolio';
    let headerBottom = 0;
    const include = el => {
      if (!el) return;
      const bounds = el.getBoundingClientRect();
      if (bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.top < vh) {
        headerBottom = Math.max(headerBottom, bounds.bottom);
      }
    };
    document.querySelectorAll('[data-portal-header]').forEach(include);
    if (isPortfolio) {
      const sections = [...document.querySelectorAll('#deck .sec')];
      let activeSection, bestArea = 0;
      for (const section of sections) {
        const r = section.getBoundingClientRect();
        const visible = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
        if (visible > bestArea) { bestArea = visible; activeSection = section; }
      }
      include(activeSection?.querySelector(':scope > .sh'));
    }
    const fallback = isPortfolio ? Math.max(90, Math.min(142, vh * .15)) : Math.max(64, Math.min(96, vh * .10));
    // Never move the control above a visible header to fit a short viewport.
    const top = Math.ceil(Math.max(fallback, headerBottom + 12));
    const available = Math.max(0, vh - top - 8);
    const gap = mobile || vh < 500 ? 7 : 9;
    const control = Math.max(32, Math.min(mobile ? 42 : 46, Math.floor((available - 3 * gap) / 4)));
    rail.style.setProperty('--portal-top', top + 'px');
    rail.style.setProperty('--portal-available', available + 'px');
    rail.style.setProperty('--portal-control', control + 'px');
    rail.style.setProperty('--portal-gap', gap + 'px');
    rail.toggleAttribute('data-constrained', available < control * 4 + gap * 3);
  }
  let positionPending = false;
  const schedulePosition = () => {
    if (positionPending) return;
    positionPending = true;
    requestAnimationFrame(() => { positionPending = false; positionRail(); });
  };
  positionRail();
  window.addEventListener('resize', schedulePosition, {passive:true});
  window.addEventListener('scroll', schedulePosition, {passive:true, capture:true});
  window.visualViewport?.addEventListener('resize', schedulePosition, {passive:true});
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedulePosition);
    document.querySelectorAll('[data-portal-header], #deck .sh, #deck').forEach(el => observer.observe(el));
  }
  document.fonts?.ready.then(schedulePosition);
  window.addEventListener('pageshow', schedulePosition);

  const entrance = [
    {translate:'32px 0', scale:'.93', opacity:0, offset:0, easing:'ease-out'},
    {translate:'-7px 0', scale:'1.04', opacity:1, offset:.56, easing:'ease-in-out'},
    {translate:'3px 0', scale:'.99', opacity:1, offset:.76, easing:'ease-in-out'},
    {translate:'-1px 0', scale:'1.005', opacity:1, offset:.90, easing:'ease-out'},
    {translate:'0 0', scale:'1', opacity:1, offset:1}
  ];
  const railAnimations = new WeakMap();

  function animateRail() {
    if (motion.matches || root.classList.contains('bourbon-admin')) return;
    actions.forEach((action, index) => {
      railAnimations.get(action)?.cancel();
      railAnimations.set(action, action.animate(entrance, {
        duration:480, delay:64 + index * 76, fill:'backwards'
      }));
    });
  }

  function makeWipe(name, position, art) {
    const wipe = document.createElement('div');
    wipe.className = 'portal-wipe';
    wipe.setAttribute('aria-hidden', 'true');
    if (position) {
      const width = Math.min(200, Math.max(40, Number(position.width) || 46));
      const height = Math.min(55, Math.max(36, Number(position.height) || 46));
      const right = Math.min(innerWidth, Math.max(0, Number(position.right) || innerWidth));
      const top = Math.min(innerHeight - height, Math.max(0, Number(position.top) || 0));
      wipe.style.setProperty('--portal-edge', (innerWidth - right) + 'px');
      wipe.style.setProperty('--portal-handle-top', top + 'px');
      wipe.style.setProperty('--portal-handle-width', width + 'px');
      wipe.style.setProperty('--portal-handle-height', height + 'px');
      const handle = document.createElement('div');
      handle.className = 'portal-wipe-handle';
      const label = document.createElement('span');
      label.textContent = name;
      handle.append(label);
      if (art) handle.append(art.cloneNode(true));
      else if (position.icon && /^[MLHVZmlhvz0-9.,\s-]{1,240}$/.test(position.icon)) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', position.icon);
        svg.append(path);
        handle.append(svg);
      }
      wipe.append(handle);
    }
    document.body.append(wipe);
    return wipe;
  }

  function cover(wipe, phase) {
    return new Promise(resolve => {
      const finished = () => { clearTimeout(fallback); resolve(); };
      const fallback = setTimeout(finished, 670);
      wipe.addEventListener('animationend', finished, {once:true});
      wipe.dataset.phase = phase;
    });
  }

  // Pages other than the portfolio/calendar pair are separate documents: the
  // curtain closes here and opens again on the destination page.
  const arrivalKey = 'bourbonWipe';
  let leaving = false;
  async function leavePage(action) {
    if (leaving) return;
    leaving = true;
    const bounds = action.getBoundingClientRect();
    const name = action.querySelector('.portal-action-label')?.textContent.trim() || '';
    const wipe = makeWipe(name, bounds, action.querySelector('svg'));
    action.classList.add('portal-drag-source');
    await cover(wipe, 'cover');
    wipe.dataset.phase = 'hold';
    try { sessionStorage.setItem(arrivalKey, String(Date.now())); } catch (_) {}
    try { window.top.location.assign(action.href); } catch (_) { window.open(action.href, '_top'); }
  }
  async function arrivePage() {
    if (!root.classList.contains('portal-arriving')) return false;
    const wipe = makeWipe('', null);
    wipe.dataset.phase = 'hold';
    root.classList.remove('portal-arriving');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    animateRail();
    await cover(wipe, 'reveal');
    wipe.remove();
    return true;
  }
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    leaving = false;
    document.querySelectorAll('.portal-wipe').forEach(wipe => wipe.remove());
    actions.forEach(action => action.classList.remove('portal-drag-source'));
  });

  const collapse = () => actions.forEach(action => action.removeAttribute('data-active'));
  const resetButton = () => {
    collapse();
    pageLink?.classList.remove('portal-drag-source');
  };
  const send = (type, extra = {}) => window.parent.postMessage({bourbonPortal:type, ...extra}, origin);
  const trusted = event => file ? event.origin === 'null' : event.origin === location.origin;
  let navigate;
  let warm;

  rail.addEventListener('pointerdown', event => { pointer = event.pointerType; });
  rail.addEventListener('click', event => {
    const action = event.target.closest('.portal-action');
    if (!action || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.detail && (pointer === 'touch' || touch.matches) && !action.hasAttribute('data-active')) {
      event.preventDefault();
      collapse();
      action.setAttribute('data-active', '');
      if (action === pageLink && !motion.matches) warm?.();
      return;
    }
    if (action !== pageLink) {
      if (motion.matches || action.getAttribute('aria-current') === 'page') { collapse(); return; }
      event.preventDefault();
      leavePage(action);
      return;
    }
    if (motion.matches && !inFrame) {
      collapse();
      return;
    }
    event.preventDefault();
    const bounds = action.getBoundingClientRect();
    const icon = action.querySelector('path')?.getAttribute('d');
    const position = {right:bounds.right, top:bounds.top, width:bounds.width, height:bounds.height, icon};
    if (!navigate(other, position)) return;
    pageLink.classList.add('portal-drag-source');
  });
  if (pageLink) pageLink.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !motion.matches) warm?.();
  });
  document.addEventListener('pointerdown', event => { if (!rail.contains(event.target)) collapse(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') collapse(); });

  const arriving = root.classList.contains('portal-arriving');
  if (arriving) arrivePage();

  if (!pageLink) {
    if (!arriving) animateRail();
    window.addEventListener('pageshow', event => { resetButton(); if (event.persisted) animateRail(); });
    return;
  }

  if (inFrame) {
    navigate = (destination, position) => {
      send('navigate', {destination, position});
      return true;
    };
    window.addEventListener('message', event => {
      if (event.source !== window.parent || !trusted(event)) return;
      if (event.data?.bourbonPortal === 'reset') resetButton();
      if (event.data?.bourbonPortal === 'enter') animateRail();
    });
    const ready = () => send('ready', {title:document.title});
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once:true});
    else ready();
    return;
  }

  const addresses = {[home]:location.href, [other]:pageLink.href};
  const labels = {portfolio:'Portfólio', cronograma:'Cronograma'};
  const titles = {[home]:document.title, [other]:labels[other] + ' · Bourbon Nutrição'};
  let active = home;
  let frame;
  let frameReady;
  let markFrameReady;
  let moving = false;
  let queued;
  const historyKey = 'bourbonPage';

  function historyFor(destination, method) {
    const state = {...history.state, [historyKey]:destination};
    try {
      history[method](state, '', addresses[destination]);
    } catch (_) {
      // A file URL may restrict history updates to its original path.
      history[method](state, '');
    }
  }
  historyFor(home, 'replaceState');

  function warmFrame() {
    if (frame) return;
    const url = new URL(addresses[other]);
    url.searchParams.set('bourbon-frame', '1');
    frame = document.createElement('iframe');
    frame.className = 'portal-page-frame';
    frame.title = labels[other];
    frame.inert = true;
    frame.src = url.href;
    frameReady = new Promise(resolve => { markFrameReady = resolve; });
    document.body.append(frame);
  }
  warm = warmFrame;

  function visibleFrame(on) {
    if (frame) {
      frame.classList.toggle('is-visible', on);
      frame.inert = !on;
      frame.contentWindow?.postMessage({bourbonPortal:'reset'}, origin);
    }
    root.classList.toggle('portal-frame-active', on);
    if (!root.classList.contains('bourbon-admin')) document.title = titles[on ? other : home];
  }

  function readyFrame() {
    return new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(Error('Portal frame unavailable')), 18000);
      frameReady.then(() => { clearTimeout(deadline); resolve(); });
    });
  }

  async function changePage(destination, position, addHistory) {
    if (destination !== home && destination !== other) return;
    if (moving) {
      if (!addHistory) queued = destination;
      return;
    }
    if (destination === active) return;
    moving = true;
    const openFrame = destination === other;
    if (openFrame) warmFrame();
    const wipe = makeWipe(labels[destination], position);
    try {
      const covered = cover(wipe, 'cover').then(() => { wipe.dataset.phase = 'hold'; });
      await Promise.all([covered, openFrame ? readyFrame() : undefined]);
      if (addHistory && active === home) addresses[home] = location.href;
      active = destination;
      visibleFrame(openFrame);
      if (addHistory) historyFor(destination, 'pushState');
      resetButton();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (openFrame) frame.contentWindow?.postMessage({bourbonPortal:'enter'}, origin);
      else animateRail();
      await cover(wipe,'reveal');
    } catch (_) {
      location.assign(addresses[destination]);
    } finally {
      wipe.remove();
      moving = false;
      if (queued) {
        const next = queued;
        queued = undefined;
        if (next !== active) changePage(next, null, false);
      }
    }
  }
  navigate = (destination, position) => {
    if (moving || active !== home) return false;
    changePage(destination, position, true);
    return true;
  };

  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || !trusted(event)) return;
    const msg = event.data;
    if (msg?.bourbonPortal === 'ready') {
      if (typeof msg.title === 'string' && msg.title.length < 160) titles[other] = msg.title;
      markFrameReady();
    }
    if (msg?.bourbonPortal === 'navigate' && active === other && msg.destination === home) {
      changePage(home, msg.position, true);
    }
  });

  window.addEventListener('popstate', event => {
    const destination = event.state?.[historyKey] || home;
    if (motion.matches || root.classList.contains('bourbon-admin')) {
      active = destination;
      visibleFrame(destination === other);
      return;
    }
    changePage(destination, null, false);
  });
  if (!arriving) animateRail();
  window.addEventListener('pageshow', event => {
    resetButton();
    if (!event.persisted) return;
    if (active === other) frame?.contentWindow?.postMessage({bourbonPortal:'enter'}, origin);
    else animateRail();
  });
})();

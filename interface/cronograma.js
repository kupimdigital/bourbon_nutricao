(() => {
  const el = id => document.getElementById(id);
  const dialog = el('dialog');
  const grid = el('bourbon-preview-layout');
  const preview = el('bourbon-post-preview');
  const details = el('bourbon-post-details');
  const controls = el('bourbon-pane-switch');
  const more = el('bourbon-show-details');
  const currentHeading = el('bourbon-modal-title');
  const positionText = el('bourbon-modal-position');
  const filterButton = el('bourbon-filter-button');
  const filterPanel = el('bourbon-modal-filters');
  const filterKind = el('bourbon-filter-kind');
  const filterMonth = el('bourbon-filter-month');
  const filterEmpty = el('bourbon-filter-empty');
  const next = el('bourbon-next');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const short = (value, max) => {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text;
  };
  const plain = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const dateText = value => String(value).split('-').reverse().join('/');
  const clock = new Intl.DateTimeFormat('sv-SE', {
    timeZone:'America/Fortaleza', year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  });
  const mobile = matchMedia('(max-width:860px)');
  const quiet = matchMedia('(prefers-reduced-motion:reduce)');
  let scene;
  let frame = 0;
  let posts = [];
  let stories = [];
  let activeEntry;
  let timeline = [];
  let currentIndex = -1;
  let swipe;
  let timer;
  let livePending = false;
  let lastRequest = 0;
  let closeTimer;
  let nextPost;
  let openSelected;
  let refreshLocal;
  let hasSharedResult = false;
  const graphics = ['dark','soft','warm'];

  function entryOf(item, story) {
    const format = plain(item.formato);
    const type = story ? 'story' :
      format.includes('reel') ? 'reel' :
      format.includes('carrossel') ? 'carousel' :
      /video|animacao/.test(format) ? 'video' : 'feed';
    return {
      item, story, type,
      key: (story ? 'story:' + item.data : 'post:' + item.codigo),
      time: item.data + 'T' + (item.hora || '00:00')
    };
  }

  const byChronology = (a,b) => a.time.localeCompare(b.time) || a.key.localeCompare(b.key);
  const matches = entry => (filterMonth.value === 'all' || entry.item.data.slice(5,7) === filterMonth.value) &&
    (filterKind.value === 'all' || filterKind.value === entry.type ||
      (filterKind.value === 'feed' && ['carousel','video'].includes(entry.type)));

  function refreshTimeline() {
    const items = [...posts.map(item => entryOf(item,false)), ...stories.map(item => entryOf(item,true))];
    const current = items.findIndex(entry => entry.key === activeEntry.key);
    if (current >= 0) items[current] = activeEntry;
    else items.push(activeEntry);
    timeline = items.filter(matches).sort(byChronology);
    currentIndex = timeline.findIndex(entry => entry.key === activeEntry.key);
    filterEmpty.hidden = Boolean(timeline.length);
    grid.hidden = !timeline.length;
    more.disabled = !timeline.length;
    positionText.textContent = currentIndex >= 0 ? (currentIndex + 1) + ' de ' + timeline.length + ' itens' :
      timeline.length ? timeline.length + ' itens' : '0 itens';
  }

  function selectEntry(entry) {
    if (entry.story) open(entry.item, true, {keepState:true});
    else openSelected?.(entry.item, {keepState:true});
  }

  function advanceItem(delta, focus = false) {
    if (!timeline.length || currentIndex < 0) return false;
    const target = timeline[currentIndex + delta];
    if (!target) return false;
    selectEntry(target);
    if (focus) {
      const dir = delta < 0 ? 'prev' : 'next';
      const arrow = preview.querySelector('[data-item-step="' + dir + '"]:not(:disabled)') ||
        preview.querySelector('[data-item-step]:not(:disabled)');
      arrow?.focus({preventScroll:true});
    }
    return true;
  }

  function applyFilters() {
    refreshTimeline();
    if (currentIndex >= 0 || !timeline.length) return;
    const target = timeline.find(entry => byChronology(entry,activeEntry) >= 0) || timeline.at(-1);
    selectEntry(target);
  }

  function setFilters(open, focus = false) {
    filterPanel.hidden = !open;
    filterButton.setAttribute('aria-expanded', String(open));
    if (focus) (open ? filterKind : filterButton).focus({preventScroll:true});
  }

  function presentation(item, story = false) {
    const production = item.producao || {};
    const format = story ? 'Story' : item.formato || 'Publicação';
    const hint = plain(story ? [item.tipo, item.formato, item.midia, item.direcao_arte, item.instrucao].join(' ') : format);
    const isCarousel = !story && hint.includes('carrossel');
    const isReel = !story && hint.includes('reel');
    const isVideo = isReel || /\b(video|filmagem|animacao|gravacao)\b/.test(hint);
    const title = story ? item.tipo || format : production.titulo_capa || item.titulo;
    const caption = story ? item.texto : production.legenda || item.objetivo;
    const content = Array.isArray(production.sequencia) ? production.sequencia.filter(Boolean) : [];
    const frames = isCarousel || isVideo ? (content.length ? content.slice() : [title]) : [title];
    const layout = story ? 'story' : isReel ? 'reel' : isVideo ? 'video' : 'feed';
    const bridge = window.BourbonVisualBridge;
    const asset = story ? bridge?.story(item.data) :
      bridge?.original(item.codigo).find(a => a.role !== 'story');
    const validAsset = Number.isFinite(asset?.width) && asset.width > 0 &&
      Number.isFinite(asset?.height) && asset.height > 0;
    const width = validAsset ? asset.width : layout === 'feed' ? 4 : 9;
    const height = validAsset ? asset.height : layout === 'feed' ? 5 : 16;
    return {title, caption, format, frames, layout, isCarousel, isVideo,
      ratio:width + ' / ' + height, halfInverseRatio:height / (2 * width), maxWidth:Math.min(360, Math.round(485 * width / height))};
  }

  function artwork(model, index) {
    const title = index ? model.frames[index] : model.title;
    const context = model.isVideo && model.frames[index] !== title ? model.frames[index] : model.caption;
    return '<div class="bourbon-art" data-layout="' + model.layout + '" data-tone="' + graphics[index % graphics.length] +
      '" style="--bourbon-art-ratio:' + model.ratio + '">' +
      '<span>Bourbon Nutrição · ' + escape(model.format) + '</span>' +
      '<strong>' + escape(short(title || 'Bourbon Nutrição', 150)) + '</strong>' +
      '<small>' + escape(short(context || 'Ciência, equilíbrio e constância.', 130)) + '</small></div>';
  }

  function renderMock() {
    const hasFrames = scene.frames.length > 1;
    const count = hasFrames || scene.isCarousel ?
      '<span aria-live="polite">' + (frame + 1) + ' de ' + scene.frames.length + '</span>' : '';
    const play = scene.isVideo ?
      '<button class="bourbon-play" type="button" data-mock="play" aria-label="' +
      (timer ? 'Pausar prévia do vídeo' : 'Reproduzir prévia do vídeo') + '">' +
      (timer ? 'Ⅱ Pausar' : '▶ Play') + '</button>' : '';
    const last = frame === scene.frames.length - 1;
    const nav = hasFrames ?
      '<button type="button" data-mock="prev" aria-label="Tela anterior"' + (frame === 0 ? ' disabled' : '') + '>‹</button>' +
      count + '<button type="button" data-mock="next" aria-label="Próxima tela"' + (last ? ' disabled' : '') + '>›</button>' : count;
    const arrow = (direction, label, glyph, disabled) =>
      '<button class="bourbon-item-arrow" type="button" data-item-step="' + direction + '" aria-label="' +
      label + '" title="' + label + '"' + (disabled ? ' disabled' : '') + '>' + glyph + '</button>';
    const back = arrow('prev','Post anterior','‹',currentIndex <= 0);
    const forward = arrow('next','Próximo post','›',currentIndex < 0 || currentIndex >= timeline.length - 1);
    preview.innerHTML = '<div class="bourbon-preview-shell" style="--bourbon-post-width:' + scene.maxWidth + 'px;--bourbon-art-half:' + scene.halfInverseRatio + '">' + back +
      '<article class="bourbon-ig" aria-label="Prévia do Instagram">' +
      '<header class="bourbon-ig-header"><span class="bourbon-ig-avatar" aria-hidden="true">B</span>' +
      '<div><strong>Bourbon Nutrição</strong><span>' + escape(scene.format) + '</span></div></header>' +
      artwork(scene, frame) + (nav || play ? '<div class="bourbon-mock-controls">' + nav + play + '</div>' : '') +
      '<p class="bourbon-mock-caption"><strong>Bourbon Nutrição</strong> ' + escape(short(scene.caption, 420)) + '</p></article>' + forward + '</div>';
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function setMode(mode, focus = true) {
    const old = grid.dataset.mode;
    grid.dataset.mode = mode;
    preview.hidden = mode === 'details';
    controls.hidden = details.hidden = mode === 'preview';
    more.setAttribute('aria-pressed', String(mode !== 'preview'));
    controls.querySelector('[data-pane-mode="details"]').hidden = mode !== 'both' || mobile.matches;
    controls.querySelector('[data-pane-mode="both"]').hidden = mode !== 'details' || mobile.matches;
    if (mode === 'details' || (mode === 'both' && mobile.matches)) {
      stop();
      if (scene) renderMock();
    }
    if (focus && old !== mode) {
      if (mode === 'preview') more.focus({preventScroll:true});
      else details.focus({preventScroll:true});
      dialog.scrollTop = 0;
    }
  }

  function close() {
    if (!dialog.open || closeTimer) return;
    stop();
    if (quiet.matches) {
      dialog.close();
      return;
    }
    dialog.classList.add('is-leaving');
    closeTimer = setTimeout(() => {
      closeTimer = undefined;
      dialog.classList.remove('is-leaving');
      dialog.close();
    }, 160);
  }

  function open(item, story = false, {keepState = false} = {}) {
    if (!keepState) {
      filterKind.value = filterMonth.value = 'all';
      setFilters(false);
    }
    activeEntry = entryOf(item,story);
    refreshTimeline();
    stop();
    clearTimeout(closeTimer);
    closeTimer = undefined;
    dialog.classList.remove('is-leaving');
    frame = 0;
    scene = presentation(item, story);
    currentHeading.textContent = story ? 'Prévia do story' : 'Prévia da publicação';
    el('bourbon-post-workflow').hidden = story;
    if (story) {
      const entries = [['Texto',item.texto],['Sticker',item.sticker],['Direção de arte',item.direcao_arte],['Produção',item.instrucao]];
      el('details').innerHTML = '<div class="eyebrow">' + escape(dateText(item.data) + ' · ' + (item.hora || '')) +
        '</div><h2>' + escape(scene.title) + '</h2>' + entries.filter(([,value]) => value)
          .map(([label,value]) => '<section><h3>' + escape(label) + '</h3><p>' + escape(value) + '</p></section>').join('');
    }
    renderMock();
    setMode(keepState ? grid.dataset.mode : 'preview', false);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function localNext(posts, statusOf) {
    const now = clock.format(new Date()).replace(' ', 'T');
    return posts.filter(post => !['Publicado','Suspenso'].includes(statusOf(post)) &&
      post.data + 'T' + (post.hora || '00:00') >= now)
      .sort((a,b) => (a.data + a.hora).localeCompare(b.data + b.hora) || a.codigo.localeCompare(b.codigo))[0];
  }

  function displayNext(post, source) {
    nextPost = post;
    const local = source === 'local';
    if (!post) {
      next.innerHTML = '<div class="bourbon-next-layout bourbon-next-empty"><div class="bourbon-next-copy">' +
        '<p class="eyebrow">Próxima publicação</p><h1>Nenhum post futuro</h1>' +
        '<p>' + (local ? 'O calendário local não tem uma publicação futura disponível.' : 'Ainda não há uma publicação futura visível ao visitante.') +
        '</p><button type="button" data-nav11="calendario">Ver calendário</button></div></div>';
      return;
    }
    const model = presentation(post);
    next.innerHTML = '<div class="bourbon-next-layout"><div class="bourbon-next-copy"><p class="eyebrow">Próxima publicação</p>' +
      '<h1>' + escape(post.titulo) + '</h1><p class="bourbon-next-meta">' +
      escape(dateText(post.data) + ' · ' + post.hora + ' · ' + model.format) + '</p>' +
      (model.caption ? '<p>' + escape(short(model.caption, 235)) + '</p>' : '') +
      '<button type="button" class="primary" data-open-next>Ver prévia</button>' +
      '<p class="bourbon-next-source">' + (local ? 'Base editorial local' : 'Calendário compartilhado') +
      '</p></div><div class="bourbon-next-visual" aria-hidden="true">' + artwork(model, 0) + '</div></div>';
  }

  function connectLive() {
    const endpoint = el('bourbon-editor-link').href;
    if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec(?:\?|$)/.test(endpoint) ||
        livePending || Date.now() - lastRequest < 15000) return;
    lastRequest = Date.now();
    livePending = true;
    const url = new URL(endpoint);
    url.search = '';
    url.searchParams.set('bourbon', 'proximo-post');
    const script = document.createElement('script');
    script.src = url.href;
    const settle = () => {
      clearTimeout(timeout);
      script.remove();
      livePending = false;
      delete window.BourbonReceberProximoPost;
    };
    const timeout = setTimeout(settle, 5500);
    window.BourbonReceberProximoPost = response => {
      if (response?.version === 1 && typeof response.post !== 'undefined') {
        hasSharedResult = true;
        displayNext(response.post, 'live');
      }
      settle();
    };
    script.addEventListener('error', settle, {once:true});
    document.head.append(script);
  }

  function setup(publications, annualStories, statusOf, onOpen) {
    posts = publications;
    stories = annualStories;
    openSelected = onOpen;
    refreshLocal = () => displayNext(localNext(posts, statusOf), 'local');
    refreshLocal();
    connectLive();
  }

  next.addEventListener('click', event => {
    if (event.target.closest('[data-open-next]') && nextPost && openSelected) openSelected(nextPost);
  });
  more.addEventListener('click', () => setMode(grid.dataset.mode === 'preview' ? 'both' : 'preview'));
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-pane-mode]');
    if (button) setMode(button.dataset.paneMode);
  });
  mobile.addEventListener('change', () => {
    if (dialog.open) setMode(grid.dataset.mode, false);
  });
  filterButton.addEventListener('click', () => setFilters(filterPanel.hidden, true));
  filterKind.addEventListener('change', applyFilters);
  filterMonth.addEventListener('change', applyFilters);
  dialog.addEventListener('pointerdown', event => {
    if (!filterPanel.hidden && !event.target.closest('.bourbon-filter-dock')) setFilters(false);
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !filterPanel.hidden) {
      event.preventDefault();
      setFilters(false, true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
    const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (delta && advanceItem(delta)) event.preventDefault();
  });

  preview.addEventListener('pointerdown', event => {
    const art = event.target.closest('.bourbon-art');
    if (!art || !event.isPrimary || event.button !== 0) return;
    swipe = {id:event.pointerId, x:event.clientX, y:event.clientY};
    art.setPointerCapture(event.pointerId);
  });
  preview.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) advanceItem(dx < 0 ? 1 : -1);
  });
  preview.addEventListener('pointercancel', event => { if (swipe?.id === event.pointerId) swipe = undefined; });

  preview.addEventListener('click', event => {
    const itemButton = event.target.closest('[data-item-step]');
    if (itemButton) {
      advanceItem(itemButton.dataset.itemStep === 'prev' ? -1 : 1, true);
      return;
    }
    const button = event.target.closest('[data-mock]');
    if (!button) return;
    const action = button.dataset.mock;
    if (action === 'play') {
      if (timer) stop();
      else if (scene.frames.length > 1) {
        if (frame === scene.frames.length - 1) frame = 0;
        timer = setInterval(() => {
          frame += 1;
          if (frame >= scene.frames.length - 1) stop();
          renderMock();
        }, 1800);
      } else {
        const art = preview.querySelector('.bourbon-art');
        if (!quiet.matches) art.animate([{opacity:.66},{opacity:1}], {duration:370});
        return;
      }
    } else {
      stop();
      frame = Math.min(scene.frames.length - 1, Math.max(0, frame + (action === 'next' ? 1 : -1)));
    }
    renderMock();
    const target = preview.querySelector('[data-mock="' + action + '"]:not(:disabled)') ||
      preview.querySelector('[data-mock]:not(:disabled)');
    target?.focus({preventScroll:true});
  });
  dialog.addEventListener('close', () => { stop(); setFilters(false); swipe = undefined; });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  window.addEventListener('pageshow', event => { if (event.persisted && refreshLocal) connectLive(); });
  window.addEventListener('focus', () => { if (refreshLocal) connectLive(); });
  const refresh = () => { if (refreshLocal && !hasSharedResult) refreshLocal(); };
  window.BourbonPostPreview = {open, close, setup, refresh, openStory:item => open(item, true)};
})();

(() => {
  const main = document.querySelector('#main-content');
  if (!main) return;
  const canScale = CSS.supports('zoom', '1.25');

  const shellSelector = '.table-shell,.mini-table-shell';
  const scopeSelector = '.section-block,.scoring,.preview-home';
  // Tables are only one kind of stats surface in the archive. Keep this
  // inventory separate from the scroll-wrapper selector.
  const groupSelector = [
    '.special-records', '.results-list', '.race-grid', '.track-event-list',
    '.track-summary', '.career-bests', '.profile-hero', '.driver-team-card',
    '.team-chooser', '.team-profile-hero', '.team-overview-grid',
    '.team-roster-grid', '.team-h2h-results',
    '.profile-charts article', '.winner-start-chart',
    '.preview-home-cards', '.preview-explore > div', '.preview-protected'
  ].join(',');
  const maxScale = 1.55;
  const minScale = 1.17;
  let frame = 0;
  let layoutWidth = document.documentElement.clientWidth;
  let sortAnchor = null;

  // Many views rebuild the entire table, including the focused sort button.
  // Remember the chosen header before the delegated sort handlers run.
  main.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const keys = [...button.attributes].filter(a => /^data-.*sort-(key|scope|mode|section)$/.test(a.name));
    if (!keys.some(a => a.name.endsWith('-key'))) return;
    const section = button.closest('.section-block');
    if (!section) return;
    const selector = 'button' + keys.map(a => '[' + a.name + '="' + CSS.escape(a.value) + '"]').join('');
    const visibleMatches = () => [...section.querySelectorAll(selector)].filter(el => el.getClientRects().length);
    sortAnchor = {
      section, visibleMatches, index: visibleMatches().indexOf(button),
      top: button.getBoundingClientRect().top, x: window.scrollX,
      innerX: button.closest(shellSelector)?.scrollLeft,
      focused: document.activeElement === button,
      url: location.href,
    };
    schedule();
  }, {capture: true});

  function restoreSortAnchor(anchor) {
    if (!anchor || anchor.url !== location.href || !anchor.section.isConnected || anchor.section.hidden) return;
    const button = anchor.visibleMatches()[anchor.index];
    if (!button) return;
    if (anchor.focused && document.activeElement === document.body) button.focus({preventScroll: true});
    const shell = button.closest(shellSelector);
    if (shell && anchor.innerX !== undefined) shell.scrollLeft = anchor.innerX;
    const dy = button.getBoundingClientRect().top - anchor.top;
    if (Math.abs(dy) > 1 || Math.abs(window.scrollX - anchor.x) > 1) {
      window.scrollTo({left: anchor.x, top: window.scrollY + dy, behavior: 'instant'});
    }
  }

  const px = value => Number.parseFloat(value) || 0;
  const trailing = style => px(style.paddingRight) + px(style.borderRightWidth);

  function reset(element, property) {
    element.style.removeProperty(property);
  }

  function measure(element) {
    if (element.closest('.fantasy-admin-panel')) return;
    const isTable = element.tagName === 'TABLE';
    const shell = isTable ? element.parentElement : element;
    const section = shell.closest(scopeSelector);
    if (!section || !element.getClientRects().length || element.closest('[hidden]')) return;
    if (isTable && (!element.tHead || !element.tBodies[0]?.rows.length)) return;
    if (!isTable && (!element.children.length || element.querySelector('table'))) return;
    const rect = element.getBoundingClientRect();
    if (rect.width < 240 || shell.scrollWidth > shell.clientWidth + 2) return;

    // A multi-column grid or horizontal flex row owns its available space.
    // Stop at that column instead of borrowing width from adjacent content.
    const path = [];
    let limit = section;
    for (let element = shell; element !== section; element = element.parentElement) {
      const parent = getComputedStyle(element.parentElement);
      const grid = parent.display.includes('grid') &&
        parent.gridTemplateColumns.trim().split(/\s+/).length > 1;
      const row = parent.display.includes('flex') && parent.flexDirection.startsWith('row');
      if (grid || row) { limit = element; break; }
      if (isTable || element !== shell) path.push(element);
    }

    const limitRect = limit.getBoundingClientRect();
    const limitStyle = getComputedStyle(limit);
    const right = Math.min(limitRect.right - trailing(limitStyle), document.documentElement.clientWidth);
    const available = Math.floor(right - rect.left - path.reduce((sum, element) =>
      sum + trailing(getComputedStyle(element)) + px(getComputedStyle(element).marginRight), 0) - 3);
    if (available < rect.width + (isTable ? 75 : 55) || available / rect.width < (isTable ? minScale : 1.12)) return;

    const scale = Math.floor(Math.min(maxScale, available / rect.width) * 100) / 100;
    return {
      table: element, shell, path, scale,
      width: Math.floor(available / scale),
      right,
    };
  }

  function fit() {
    if (!canScale) return;
    main.querySelectorAll('[style*="--fit-table-scale"]').forEach(table => {
      reset(table, '--fit-table-scale');
      reset(table, '--fit-table-width');
      table.removeAttribute('data-fit-table');
    });
    main.querySelectorAll('[data-fit-table-host]').forEach(element =>
      element.removeAttribute('data-fit-table-host'));
    if (document.documentElement.clientWidth < 760) return;

    const tableSelector = shellSelector.split(',').map(sel => sel + ' > table').join(',');
    const plans = [...main.querySelectorAll(tableSelector + ',' + groupSelector)].map(measure).filter(Boolean);
    // Avoid compounded font scaling when a stat group contains another group.
    const scaled = new Set(plans.map(plan => plan.table));
    const eligible = plans.filter(({table}) => {
      for (let parent = table.parentElement; parent !== main; parent = parent.parentElement) {
        if (scaled.has(parent)) return false;
      }
      return true;
    });
    for (const {table, path, scale, width} of eligible) {
      path.forEach(element => element.setAttribute('data-fit-table-host', ''));
      table.style.setProperty('--fit-table-scale', scale);
      table.style.setProperty('--fit-table-width', width + 'px');
      table.setAttribute('data-fit-table', '');
    }

    // Leave the original table intact if a browser or unusually long cell
    // still needs more room after scaling.
    for (const {table, shell, right} of eligible) {
      if (shell.scrollWidth > shell.clientWidth + 2 ||
          table.getBoundingClientRect().right > right + 1) {
        reset(table, '--fit-table-scale');
        reset(table, '--fit-table-width');
        table.removeAttribute('data-fit-table');
      }
    }
    for (const element of main.querySelectorAll('[data-fit-table-host]')) {
      if (!element.querySelector('[data-fit-table]')) element.removeAttribute('data-fit-table-host');
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      const anchor = sortAnchor;
      sortAnchor = null;
      try { fit(); }
      finally { restoreSortAnchor(anchor); }
    });
  }

  // Ignore background updates (such as the rotating fact in the hidden
  // snapshot). A visible table/filter change or a newly opened section still
  // needs measuring.
  new MutationObserver(records => {
    if (records.some(({target}) => !target.closest('[hidden]'))) schedule();
  }).observe(main, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open']
  });

  // Mobile browser toolbars change the visible height as the user scrolls.
  // Resetting zoom during that event can temporarily shorten the document,
  // clamping the scroll position before the larger layout is restored.
  window.addEventListener('resize', () => {
    const width = document.documentElement.clientWidth;
    if (width === layoutWidth) return;
    layoutWidth = width;
    schedule();
  }, {passive: true});
  document.fonts?.ready.then(schedule);
  schedule();
})();

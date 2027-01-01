(() => {
  if (window.__lameCategoryDropdownBound) return;
  window.__lameCategoryDropdownBound = true;

  const getPanel = (root) => {
    if (!root) return null;
    const trigger = root.querySelector('[data-lame-category-trigger]');
    const panelId = trigger?.getAttribute('aria-controls');
    if (panelId) {
      const byId = document.getElementById(panelId);
      if (byId) return byId;
    }
    return root.querySelector('[data-lame-category-panel]');
  };

  const positionPopoverPanel = (root, panel) => {
    if (!root || !panel || root.dataset.lameDropdownMode !== 'popover' || panel.hidden) return;
    panel.style.setProperty('--lame-popover-x', '0px');
    const rect = panel.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const edgePadding = 12;
    let shiftX = 0;
    if (rect.right > viewportWidth - edgePadding) {
      shiftX = viewportWidth - edgePadding - rect.right;
    }
    if (rect.left + shiftX < edgePadding) {
      shiftX = edgePadding - rect.left;
    }
    panel.style.setProperty('--lame-popover-x', `${Math.round(shiftX)}px`);
  };

  const closeRoot = (root) => {
    if (!root) return;
    const trigger = root.querySelector('[data-lame-category-trigger]');
    const panel = getPanel(root);
    if (!trigger || !panel) return;
    trigger.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    panel.style.removeProperty('--lame-popover-x');
    root.classList.remove('is-open');
  };

  const bindRoots = () => {
    const roots = document.querySelectorAll('[data-lame-category-dropdown]:not([data-lame-category-bound])');
    if (!roots.length) return;

    const closeAll = (except) => {
      document.querySelectorAll('[data-lame-category-dropdown]').forEach((root) => {
        if (root === except) return;
        closeRoot(root);
      });
    };

    roots.forEach((root) => {
      root.setAttribute('data-lame-category-bound', '');
      const trigger = root.querySelector('[data-lame-category-trigger]');
      const panel = getPanel(root);
      if (!trigger || !panel) return;

      if (root.dataset.lameDropdownMode !== 'popover') {
        const row = root.closest('.header__row--bottom') || root.closest('.header__row');
        if (row) row.insertAdjacentElement('afterend', panel);
      }

      const open = (focusFirst = false) => {
        closeAll(root);
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        root.classList.add('is-open');
        positionPopoverPanel(root, panel);
        requestAnimationFrame(() => positionPopoverPanel(root, panel));
        if (focusFirst) {
          const firstLink = panel.querySelector('a');
          firstLink?.focus();
        }
      };

      const close = () => {
        closeRoot(root);
      };

      const toggle = () => {
        if (root.classList.contains('is-open')) {
          close();
        } else {
          open();
        }
      };

      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
      });

      trigger.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          open(true);
        }
      });

      panel.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', close);
      });

      const handleFocusOut = (event) => {
        if (!root.classList.contains('is-open')) return;
        const nextTarget = event.relatedTarget;
        if (nextTarget instanceof Node && (root.contains(nextTarget) || panel.contains(nextTarget))) {
          return;
        }
        close();
      };

      root.addEventListener('focusout', handleFocusOut);
      if (panel.parentElement !== root) {
        panel.addEventListener('focusout', handleFocusOut);
      }
    });

    if (!window.__lameCategoryDropdownDocBound) {
      window.__lameCategoryDropdownDocBound = true;

      document.addEventListener('click', (event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-lame-category-dropdown], [data-lame-category-panel]')
        ) {
          return;
        }
        document.querySelectorAll('[data-lame-category-dropdown].is-open').forEach((root) => {
          closeRoot(root);
        });
      });

      document.addEventListener('keydown', (event) => {
        const openDropdown = document.querySelector('[data-lame-category-dropdown].is-open');
        if (!openDropdown) return;
        const trigger = openDropdown.querySelector('[data-lame-category-trigger]');
        const panel = getPanel(openDropdown);
        if (!trigger || !panel || panel.hidden) return;

        if (event.key === 'Escape') {
          closeRoot(openDropdown);
          trigger.focus();
          return;
        }

        const links = Array.from(panel.querySelectorAll('a'));
        if (!links.length) return;
        const activeIndex = links.indexOf(document.activeElement);

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          const nextIndex = activeIndex < links.length - 1 ? activeIndex + 1 : 0;
          links[nextIndex].focus();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          if (activeIndex <= 0) {
            links[links.length - 1].focus();
          } else {
            links[activeIndex - 1].focus();
          }
        } else if (event.key === 'Home') {
          event.preventDefault();
          links[0].focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          links[links.length - 1].focus();
        }
      });

      let resizeRafId = null;
      const handleViewportResize = () => {
        if (resizeRafId !== null) return;
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = null;
          const isDrawerViewport = window.matchMedia('(max-width: 1023px)').matches;
          const openDropdowns = document.querySelectorAll('[data-lame-category-dropdown].is-open');
          openDropdowns.forEach((root) => {
            const header = root.closest('#header-component');
            if (isDrawerViewport || header?.dataset.menuStyle === 'drawer') {
              closeRoot(root);
              return;
            }
            positionPopoverPanel(root, getPanel(root));
          });
        });
      };

      window.addEventListener('resize', handleViewportResize, { passive: true });
      window.visualViewport?.addEventListener('resize', handleViewportResize, { passive: true });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindRoots);
  } else {
    bindRoots();
  }
})();

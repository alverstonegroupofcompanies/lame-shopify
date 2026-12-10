const selectors = {
  root: '[data-lame-customer-profile]',
  countrySelect: '[data-address-country-select]',
  toggleAddress: '[data-toggle-address]',
  cancelAddress: '[data-cancel-address]',
  deleteAddress: '[data-delete-address]',
  editToggle: '[data-edit-toggle]',
  editCancel: '[data-edit-cancel]',
  bankForm: 'form.lame-profile__form--bank',
};

const attrs = {
  expanded: 'aria-expanded',
  confirmMessage: 'data-confirm-message',
};

class LameCustomerProfile {
  constructor(root) {
    this.root = root;
    this._setupCountries();
    this._setupAddressListeners();
    this._setupEditPanels();
    this._setupBankForm();
    this._setupSidebarNav();
    this._openAddAddressFromHash();
  }

  _setupCountries() {
    if (typeof Shopify === 'undefined' || !Shopify.CountryProvinceSelector) return;

    const newCountry = this.root.querySelector('#AddressCountryNew');
    if (newCountry) {
      new Shopify.CountryProvinceSelector('AddressCountryNew', 'AddressProvinceNew', {
        hideElement: 'AddressProvinceContainerNew',
      });
    }

    this.root.querySelectorAll(selectors.countrySelect).forEach((select) => {
      const formId = select.dataset.formId;
      if (!formId) return;
      new Shopify.CountryProvinceSelector(
        `AddressCountry_${formId}`,
        `AddressProvince_${formId}`,
        {
          hideElement: `AddressProvinceContainer_${formId}`,
        }
      );
    });
  }

  _setupAddressListeners() {
    this.root.querySelectorAll(selectors.toggleAddress).forEach((button) => {
      button.addEventListener('click', () => this._togglePanel(button));
    });

    this.root.querySelectorAll(selectors.cancelAddress).forEach((button) => {
      button.addEventListener('click', () => {
        const panel =
          button.closest('.lame-profile__card-edit') ||
          button.closest('.lame-profile__card-edit--inset');
        const panelId = panel?.id;
        const toggle = panelId
          ? this.root.querySelector(`[aria-controls="${panelId}"]`)
          : null;
        if (toggle) {
          this._setPanelOpen(toggle, false);
        } else if (panel) {
          panel.hidden = true;
        }
      });
    });

    this.root.querySelectorAll(selectors.deleteAddress).forEach((button) => {
      button.addEventListener('click', () => {
        const message = button.getAttribute(attrs.confirmMessage);
        if (message && confirm(message) && typeof Shopify !== 'undefined') {
          Shopify.postLink(button.dataset.target, {
            parameters: { _method: 'delete' },
          });
        }
      });
    });
  }

  _setupEditPanels() {
    this.root.querySelectorAll(selectors.editToggle).forEach((button) => {
      button.addEventListener('click', () => this._togglePanel(button));
    });

    this.root.querySelectorAll(selectors.editCancel).forEach((button) => {
      button.addEventListener('click', () => {
        const panelId = button.getAttribute('aria-controls');
        const toggle = panelId
          ? this.root.querySelector(`[aria-controls="${panelId}"][data-edit-toggle]`)
          : null;
        if (toggle) {
          this._setPanelOpen(toggle, false);
        }
      });
    });
  }

  _togglePanel(button) {
    const isOpen = button.getAttribute(attrs.expanded) === 'true';
    this._setPanelOpen(button, !isOpen);
  }

  _setPanelOpen(button, open) {
    button.setAttribute(attrs.expanded, String(open));
    const panelId = button.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (panel) {
      panel.hidden = !open;
    }

    if (button.hasAttribute('data-edit-toggle') && panelId) {
      const view =
        button.closest('.lame-acct-card, .lame-profile__card, .lame-acct-bank')?.querySelector('[data-profile-view]') ||
        this.root.querySelector(`[data-profile-view]`);
      if (view) {
        view.hidden = open;
      }
      if (open && panelId === 'AccountEditForm') {
        const settings = document.getElementById('account-settings');
        settings?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        this.root.querySelectorAll('[data-profile-nav]').forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === '#account-settings');
        });
      }
    }
  }

  _setupSidebarNav() {
    const navLinks = this.root.querySelectorAll('[data-profile-nav]');
    navLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        const href = link.getAttribute('href');
        let hash = link.hash;
        if (!hash && href && href.includes('#')) {
          hash = href.slice(href.indexOf('#'));
        }
        if (!hash || !hash.startsWith('#')) return;
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        navLinks.forEach((item) => {
          item.classList.remove('is-active');
        });
        link.classList.add('is-active');
        if (history.replaceState) {
          history.replaceState(null, '', hash);
        }
      });
    });

    if ('IntersectionObserver' in window) {
      const panels = this.root.querySelectorAll('.lame-profile__panel[id]');
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              navLinks.forEach((link) => {
                const linkHash = link.hash ? link.hash.replace('#', '') : '';
                const href = link.getAttribute('href') || '';
                const matches = linkHash === id || href.endsWith('#' + id);
                link.classList.toggle('is-active', matches);
              });
            }
          });
        },
        { rootMargin: '-15% 0px -60% 0px' }
      );
      panels.forEach((p) => observer.observe(p));
    }
  }

  _openAddAddressFromHash() {
    if (window.location.hash === '#add-address') {
      const addBtn = this.root.querySelector('[aria-controls="AddressNewForm"]');
      if (addBtn) {
        this._setPanelOpen(addBtn, true);
        document.getElementById('AddressNewForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  _setupBankForm() {
    const form = this.root.querySelector(selectors.bankForm);
    if (!form) return;

    form.addEventListener('submit', () => {
      const bodyField = form.querySelector('[data-bank-body]');
      if (!bodyField) return;

      const fields = form.querySelectorAll('[data-bank-field]');
      const lines = ['Bank details update from customer profile:'];
      fields.forEach((field) => {
        const label = field.getAttribute('data-bank-field');
        const value = field.value.trim();
        if (value) {
          lines.push(`${label}: ${value}`);
        }
      });
      bodyField.value = lines.join('\n');
    });
  }
}

function syncAccountWishlistCount(root) {
  const STORAGE_KEY = 'lame:wishlist:v1';
  const badges = root.querySelectorAll('[data-account-wishlist-count]');
  const stats = root.querySelectorAll('[data-account-wishlist-stat]');
  if (!badges.length && !stats.length) return;

  let count = 0;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      count = Array.isArray(parsed) ? parsed.length : 0;
    }
  } catch (_e) {
    count = 0;
  }

  badges.forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count < 1;
  });
  stats.forEach((stat) => {
    stat.textContent = String(count);
  });
}

function syncAccountWishlistPreview(root) {
  const STORAGE_KEY = 'lame:wishlist:v1';
  const preview = root.querySelector('[data-account-wishlist-preview]');
  if (!(preview instanceof HTMLElement)) return;

  const empty = preview.querySelector('[data-account-wishlist-empty]');
  const filled = preview.querySelector('[data-account-wishlist-filled]');
  const list = preview.querySelector('[data-account-wishlist-list]');
  if (!(list instanceof HTMLElement) || !(filled instanceof HTMLElement) || !(empty instanceof HTMLElement)) return;

  let items = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      items = Array.isArray(parsed) ? parsed : [];
    }
  } catch (_e) {
    items = [];
  }

  if (!items.length) {
    list.innerHTML = '';
    filled.hidden = true;
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  filled.hidden = false;

  const safe = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const fmtInr = (cents) =>
    'Rs. ' + (Number(cents || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const slice = items.slice(0, 8);
  list.className = 'lame-prof-hgrid';
  list.innerHTML = slice
    .map((item) => {
      const handle = item.handle || (item.url && item.url.includes('/products/') ? item.url.split('/products/')[1].split(/[?#]/)[0] : '');
      const url = item.url || (handle ? `/products/${handle}` : '#');
      const title = item.title || '';
      const img = item.image || '';
      const price = item.price || '';
      const id = item.id != null ? String(item.id) : '';
      return `
        <li class="lame-prof-wcard" data-wish-handle="${safe(handle)}" data-wish-id="${safe(id)}">
          <div class="lame-prof-wcard__media">
            <a href="${safe(url)}" class="lame-prof-wcard__img-link">
              ${img ? `<img class="lame-prof-wcard__img" src="${safe(img)}" alt="${safe(title)}" loading="lazy" width="180" height="180">` : `<span class="lame-profile__wishlist-fallback" aria-hidden="true"></span>`}
            </a>
            <button type="button" class="lame-prof-wcard__remove" data-wish-remove="${safe(id)}" data-wish-remove-handle="${safe(handle)}" aria-label="Remove ${safe(title)} from wishlist" title="Remove from wishlist">&times;</button>
            <span class="lame-prof-wcard__stock" data-wish-stock>In Stock</span>
          </div>
          <div class="lame-prof-wcard__body">
            <a class="lame-prof-wcard__title" href="${safe(url)}">${safe(title)}</a>
            <div class="lame-prof-wcard__prices">
              <span class="lame-prof-wcard__price" data-wish-price>${safe(price)}</span>
              <s class="lame-prof-wcard__compare" data-wish-compare hidden></s>
            </div>
            <button type="button" class="lame-prof-wcard__atc" data-wish-atc data-variant-id="">Add to Cart</button>
          </div>
        </li>`;
    })
    .join('');

  /* Hydrate live compare-at discount price, stock availability, and variant ID for Add to Cart */
  list.querySelectorAll('.lame-prof-wcard[data-wish-handle]').forEach(async (card) => {
    const handle = card.getAttribute('data-wish-handle');
    if (!handle) return;
    try {
      const res = await fetch(`/products/${encodeURIComponent(handle)}.js`);
      if (!res.ok) return;
      const p = await res.json();
      const v = (p.variants || []).find((x) => x.available) || (p.variants || [])[0];
      const stockEl = card.querySelector('[data-wish-stock]');
      const priceEl = card.querySelector('[data-wish-price]');
      const cmpEl = card.querySelector('[data-wish-compare]');
      const atcBtn = card.querySelector('[data-wish-atc]');
      if (v) {
        if (priceEl) priceEl.textContent = fmtInr(v.price);
        if (cmpEl && v.compare_at_price && v.compare_at_price > v.price) {
          cmpEl.textContent = fmtInr(v.compare_at_price);
          cmpEl.hidden = false;
        }
        if (stockEl) {
          stockEl.textContent = v.available ? 'In Stock' : 'Out of Stock';
          stockEl.classList.toggle('is-oos', !v.available);
        }
        if (atcBtn) {
          atcBtn.setAttribute('data-variant-id', String(v.id));
          if (!v.available) {
            atcBtn.disabled = true;
            atcBtn.textContent = 'Out of Stock';
          }
        }
      }
    } catch (_e) {}
  });

  if (!list.dataset.wishBound) {
    list.dataset.wishBound = 'true';
    list.addEventListener('click', async (e) => {
      const rem = e.target.closest('[data-wish-remove]');
      if (rem) {
        const rid = rem.getAttribute('data-wish-remove');
        const rHandle = rem.getAttribute('data-wish-remove-handle');
        try {
          const cur = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
          const next = Array.isArray(cur)
            ? cur.filter((x) => String(x.id || '') !== rid && (!rHandle || x.handle !== rHandle))
            : [];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          document.dispatchEvent(new CustomEvent('lame:wishlistchange'));
        } catch (_e) {}
        return;
      }

      const atc = e.target.closest('[data-wish-atc]');
      if (atc && !atc.disabled) {
        const vid = atc.getAttribute('data-variant-id');
        if (!vid) {
          const link = atc.closest('.lame-prof-wcard')?.querySelector('.lame-prof-wcard__title');
          if (link) window.location.href = link.getAttribute('href') || '#';
          return;
        }
        const orig = atc.textContent;
        atc.disabled = true;
        atc.textContent = 'Adding…';
        try {
          const r = await fetch('/cart/add.js', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ id: Number(vid), quantity: 1 }),
          });
          if (r.ok) {
            atc.textContent = 'Added ✓';
            document.dispatchEvent(new CustomEvent('cart:refresh'));
            setTimeout(() => { atc.disabled = false; atc.textContent = orig; }, 1600);
          } else {
            atc.disabled = false;
            atc.textContent = orig;
          }
        } catch (_e) {
          atc.disabled = false;
          atc.textContent = orig;
        }
      }
    });
  }
}

function syncRecentlyViewed(root) {
  const list = root.querySelector('[data-recently-viewed-list]');
  const empty = root.querySelector('[data-recently-viewed-empty]');
  if (!(list instanceof HTMLElement) || !(empty instanceof HTMLElement)) return;
  let items = [];
  try {
    const raw = localStorage.getItem('lame:recently_viewed:v1') || localStorage.getItem('recently_viewed');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    }
  } catch (_e) {}
  if (!items.length) return;
  const safe = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  empty.hidden = true;
  list.hidden = false;
  list.innerHTML = items.slice(0, 6).map((it) => {
    const url = it.url || (it.handle ? `/products/${it.handle}` : '#');
    return `<li class="lame-prof-wcard"><div class="lame-prof-wcard__media"><a href="${safe(url)}" class="lame-prof-wcard__img-link">${it.image ? `<img class="lame-prof-wcard__img" src="${safe(it.image)}" alt="${safe(it.title)}" loading="lazy">` : ''}</a></div><div class="lame-prof-wcard__body"><a class="lame-prof-wcard__title" href="${safe(url)}">${safe(it.title)}</a>${it.price ? `<div class="lame-prof-wcard__prices"><span class="lame-prof-wcard__price">${safe(it.price)}</span></div>` : ''}</div></li>`;
  }).join('');
}

function setupAccountAnchorScroll(root) {
  root.querySelectorAll('.lame-profile__quick-card[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href')?.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (history.replaceState) {
        history.replaceState(null, '', `#${id}`);
      }
    });
  });
}

function initLameCustomerProfile() {
  document.querySelectorAll(selectors.root).forEach((root) => {
    new LameCustomerProfile(root);
    syncAccountWishlistCount(root);
    syncAccountWishlistPreview(root);
    syncRecentlyViewed(root);
    setupAccountAnchorScroll(root);
  });
}

document.addEventListener('lame:wishlistchange', () => {
  document.querySelectorAll(selectors.root).forEach((root) => {
    syncAccountWishlistCount(root);
    syncAccountWishlistPreview(root);
  });
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLameCustomerProfile);
} else {
  initLameCustomerProfile();
}

document.addEventListener('shopify:section:load', initLameCustomerProfile);

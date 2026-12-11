// Mock forms: one native <dialog>, five forms cloned from <template>s.
// Frontend-only demo. Nothing is stored or sent: no network calls, no storage,
// no form action. Submitting shows a success state and clears the fields.

type FormId = 'member' | 'volunteer' | 'affiliate' | 'stall' | 'tickets';
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Pick = { qty: number; type: string; price: number };

// Opening a form keeps the section anchors meaningful in the address bar.
const HASH: Record<FormId, string> = {
  member: '#join',
  affiliate: '#join',
  volunteer: '#volunteer',
  stall: '#stalls',
  tickets: '#tickets',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const dialog = document.querySelector<HTMLDialogElement>('[data-form-dialog]');
const sheet = dialog?.querySelector<HTMLElement>('[data-dialog-body]') ?? null;
const canModal = !!dialog && typeof dialog.showModal === 'function';

let trigger: HTMLElement | null = null;
let inlineHost: HTMLElement | null = null;

// ---------- Helpers ----------
const isVisible = (el: HTMLElement) => el.getClientRects().length > 0;

const londonParts = (opts: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', ...opts })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );

/** Today's date in the UK as YYYY-MM-DD, for the early-bird cut-off. */
const londonToday = () => {
  const p = londonParts({ year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
};

/** "£8" → 8, "Free" → 0 */
const parsePrice = (s: string) => {
  const m = s.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : 0;
};

const money = (n: number) =>
  new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);

const clampQty = (v: string) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 0;
};

const focusTitle = (host: HTMLElement) => host.querySelector<HTMLElement>('#fd-title')?.focus({ preventScroll: true });

// ---------- Open / close ----------
function openForm(id: FormId, from: HTMLElement): boolean {
  const tpl = document.getElementById(`form-tpl-${id}`);
  if (!(tpl instanceof HTMLTemplateElement)) return false;

  trigger = from;
  history.replaceState(history.state, '', HASH[id]);

  if (canModal && dialog && sheet) {
    mount(tpl, id, sheet);
    dialog.setAttribute('aria-labelledby', 'fd-title');
    const root = document.documentElement;
    root.style.setProperty('--fd-scrollbar', `${window.innerWidth - root.clientWidth}px`);
    dialog.showModal();
    root.classList.add('fd-lock');
    sheet.scrollTop = 0;
    focusTitle(sheet);
  } else {
    openInline(tpl, id, from);
  }
  return true;
}

/** Fallback without <dialog>: the same sheet, shown inline at the end of the trigger's section. */
function openInline(tpl: HTMLTemplateElement, id: FormId, from: HTMLElement) {
  inlineHost?.remove();
  const host = document.createElement('div');
  host.className = 'fd-sheet fd-inline';
  mount(tpl, id, host);
  const section = from.closest('section');
  const parent = section?.querySelector(':scope > .container') ?? section ?? document.querySelector('main');
  parent?.append(host);
  inlineHost = host;
  host.scrollIntoView({ block: 'start' });
  focusTitle(host);
}

function closeForm() {
  if (inlineHost) {
    inlineHost.remove();
    inlineHost = null;
    restoreFocus();
  } else if (dialog?.open) {
    dialog.close(); // the 'close' handler tidies up
  }
}

function restoreFocus() {
  const t = trigger;
  trigger = null;
  if (t?.isConnected) t.focus({ preventScroll: true });
}

function mount(tpl: HTMLTemplateElement, id: FormId, host: HTMLElement) {
  host.replaceChildren(tpl.content.cloneNode(true));
  // The status region exists before the success message is put in it, so it is announced.
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  host.append(status);
  const form = host.querySelector('form');
  if (form) setupForm(form, id, host, status);
}

// Any [data-open-form] opens its form; any [data-close] inside the sheet closes it.
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target instanceof Element ? event.target : null;

  const opener = target?.closest<HTMLElement>('[data-open-form]');
  if (opener) {
    if (openForm(opener.dataset.openForm as FormId, opener)) event.preventDefault();
    return;
  }

  const closer = target?.closest<HTMLElement>('[data-close]');
  if (closer && (dialog?.contains(closer) || inlineHost?.contains(closer))) {
    event.preventDefault();
    closeForm();
  }
});

if (dialog && sheet) {
  // Esc fires 'cancel' then 'close' natively; the close button and Cancel call close().
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('fd-lock');
    sheet.replaceChildren();
    restoreFocus();
  });

  // Backdrop click: the frame fills the dialog box, so only the ::backdrop targets the dialog itself.
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedBackdrop = e.target === dialog;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && pressedBackdrop) dialog.close();
    pressedBackdrop = false;
  });

  // Small screens: the buttons are sticky at the bottom; keep a focused field clear of them.
  sheet.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLElement) || !el.matches('input, select, textarea')) return;
    const bar = sheet.querySelector<HTMLElement>('.fd-actions');
    if (!bar || getComputedStyle(bar).position !== 'sticky') return;
    requestAnimationFrame(() => {
      const over = el.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top;
      if (over > 0) sheet.scrollBy({ top: over });
    });
  });

  // Keep Tab inside the sheet (the browser would otherwise let it reach its own toolbar).
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isVisible);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialog.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

// ---------- One form ----------
function setupForm(form: HTMLFormElement, id: FormId, host: HTMLElement, status: HTMLElement) {
  const summary = form.querySelector<HTMLElement>('[data-summary]');
  const summaryItems = new Map<HTMLElement, HTMLLIElement>();
  const touched = new WeakSet<EventTarget>();
  let submitted = false;

  // Everything that validates carries data-describedby: fields, lone checkboxes, groups.
  const targets = () => Array.from(form.querySelectorAll<HTMLElement>('[data-describedby]'));
  const targetFor = (el: Element | null) =>
    el instanceof HTMLElement ? (el.hasAttribute('data-describedby') ? el : el.closest<HTMLElement>('fieldset[data-describedby]')) : null;
  const focusTargetFor = (el: HTMLElement) =>
    el instanceof HTMLFieldSetElement ? el.querySelector<HTMLElement>('input:not([disabled])') ?? el : el;

  // --- tickets ---
  const rows = Array.from(form.querySelectorAll<HTMLElement>('[data-ticket]'));
  const totalEl = form.querySelector<HTMLElement>('[data-total]');
  const qtyOf = (row: HTMLElement) => row.querySelector<HTMLInputElement>('[data-qty]')!;
  const ticketCount = () => rows.reduce((n, row) => n + clampQty(qtyOf(row).value), 0);
  const picks = (): Pick[] =>
    rows
      .map((row) => ({ qty: clampQty(qtyOf(row).value), type: row.dataset.type ?? '', price: parsePrice(row.dataset.price ?? '') }))
      .filter((p) => p.qty > 0);

  const updateTickets = () => {
    let total = 0;
    rows.forEach((row) => {
      const qty = clampQty(qtyOf(row).value);
      total += qty * parsePrice(row.dataset.price ?? '');
      const closed = row.dataset.closed === 'true';
      row.querySelector('[data-step="-1"]')?.setAttribute('aria-disabled', String(closed || qty <= 0));
      row.querySelector('[data-step="1"]')?.setAttribute('aria-disabled', String(closed || qty >= 10));
    });
    if (totalEl) totalEl.textContent = money(total);
  };

  if (rows.length) {
    const today = londonToday();
    rows.forEach((row) => {
      const until = row.dataset.until;
      if (until && today > until) {
        row.dataset.closed = 'true';
        row.classList.add('is-closed');
        const qty = qtyOf(row);
        qty.value = '0';
        qty.disabled = true;
        row.querySelector<HTMLElement>('.fd-tix__closed')?.removeAttribute('hidden');
      }
    });
    updateTickets();

    form.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-step]') : null;
      if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
      const row = btn.closest<HTMLElement>('[data-ticket]');
      if (!row || row.dataset.closed === 'true') return;
      const qty = qtyOf(row);
      qty.value = String(clampQty(String(clampQty(qty.value) + Number(btn.dataset.step))));
      updateTickets();
      const group = form.querySelector<HTMLElement>('[data-tickets]');
      if (group && (submitted || group.getAttribute('aria-invalid') === 'true')) revalidate(group);
    });
  }

  // --- character counter: visible count updates live; screen readers hear it once typing pauses ---
  form.querySelectorAll<HTMLElement>('[data-count-live]').forEach((live) => {
    const field = live.closest('[data-field]');
    const box = field?.querySelector('textarea');
    const out = field?.querySelector('[data-char-count]');
    const max = Number(live.dataset.max);
    if (!box || !out) return;
    let timer = 0;
    box.addEventListener('input', () => {
      out.textContent = String(box.value.length);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        live.textContent = `${max - box.value.length} characters left`;
      }, 1200);
    });
  });

  // --- validation ---
  const messageFor = (el: HTMLElement): string => {
    const d = el.dataset;
    if (el.matches('fieldset[data-group-required]')) return el.querySelector('input:checked') ? '' : d.msgMissing ?? '';
    if (el.matches('fieldset[data-tickets]')) return ticketCount() > 0 ? '' : d.msgMissing ?? '';
    const c = el as Control;
    const isBox = c instanceof HTMLInputElement && c.type === 'checkbox';
    if (c.required && !isBox && !c.value.trim()) return d.msgMissing || c.validationMessage;
    const v = c.validity;
    if (v.valid) return '';
    if (v.valueMissing) return d.msgMissing || c.validationMessage;
    if (v.badInput || v.typeMismatch || v.patternMismatch || v.tooShort || v.stepMismatch) return d.msgInvalid || c.validationMessage;
    if (v.rangeUnderflow || v.rangeOverflow) return d.msgRange || c.validationMessage;
    return c.validationMessage;
  };

  const setError = (el: HTMLElement, msg: string) => {
    const wrap = el.closest('[data-field]');
    const err = wrap?.querySelector<HTMLElement>(':scope > [data-error]');
    const text = err?.querySelector('[data-error-text]');
    const base = el.dataset.describedby ?? '';
    if (!err || !text) return;
    if (msg) {
      text.textContent = msg;
      err.hidden = false;
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', [base, err.id].filter(Boolean).join(' '));
    } else {
      err.hidden = true;
      el.removeAttribute('aria-invalid');
      if (base) el.setAttribute('aria-describedby', base);
      else el.removeAttribute('aria-describedby');
    }
  };

  const revalidate = (el: HTMLElement) => {
    const msg = messageFor(el);
    setError(el, msg);
    if (!msg) {
      summaryItems.get(el)?.remove();
      summaryItems.delete(el);
      if (summary && !summaryItems.size) summary.hidden = true;
    }
  };

  const renderSummary = (errors: { el: HTMLElement; msg: string }[]) => {
    if (!summary) return;
    summaryItems.clear();
    summary.replaceChildren();
    summary.hidden = false;
    const heading = document.createElement('h3');
    heading.textContent = errors.length === 1 ? 'Fix this to post the form' : `Fix these ${errors.length} things to post the form`;
    const list = document.createElement('ul');
    errors.forEach(({ el, msg }) => {
      const focusEl = focusTargetFor(el);
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${focusEl.id}`;
      a.textContent = msg;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        focusEl.focus();
      });
      li.append(a);
      list.append(li);
      summaryItems.set(el, li);
    });
    summary.append(heading, list);
  };

  // Typing marks a field as touched; errors appear on leaving it, and clear as soon as it is fixed.
  form.addEventListener('input', (e) => {
    touched.add(e.target as EventTarget);
    if (e.target instanceof HTMLInputElement && e.target.matches('[data-qty]')) updateTickets();
    const t = targetFor(e.target as Element);
    if (t && t.getAttribute('aria-invalid') === 'true') revalidate(t);
  });

  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.matches('[data-qty]')) {
      el.value = String(clampQty(el.value));
      updateTickets();
    }
    const t = targetFor(el as Element);
    if (t && (submitted || t.getAttribute('aria-invalid') === 'true')) revalidate(t);
  });

  form.addEventListener('focusout', (e) => {
    const t = targetFor(e.target as Element);
    if (!t) return;
    // groups validate when focus leaves the whole group
    if (t instanceof HTMLFieldSetElement && e.relatedTarget instanceof Node && t.contains(e.relatedTarget)) return;
    if (submitted || touched.has(e.target as EventTarget)) revalidate(t);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitted = true;
    const errors = targets()
      .map((el) => ({ el, msg: messageFor(el) }))
      .map((x) => (setError(x.el, x.msg), x))
      .filter((x) => x.msg);

    if (errors.length) {
      renderSummary(errors);
      focusTargetFor(errors[0].el).focus();
      return;
    }

    const chosen = id === 'tickets' ? picks() : null;
    form.reset(); // clear what was typed; nothing is kept
    showSent(host, status, chosen);
  });
}

// ---------- Success: the stamped confirmation ----------
function showSent(host: HTMLElement, status: HTMLElement, chosen: Pick[] | null) {
  const tpl = document.getElementById('form-tpl-sent');
  if (!(tpl instanceof HTMLTemplateElement)) return;
  host.querySelector('[data-form-view]')?.remove();

  const frag = tpl.content.cloneNode(true) as DocumentFragment;
  const day = londonParts({ day: 'numeric', month: 'short' });
  const year = londonParts({ year: 'numeric' });
  const dayEl = frag.querySelector('[data-postmark-day]');
  const yearEl = frag.querySelector('[data-postmark-year]');
  if (dayEl) dayEl.textContent = `${day.day} ${String(day.month).toUpperCase()}`;
  if (yearEl) yearEl.textContent = String(year.year);

  if (chosen?.length) {
    const box = frag.querySelector<HTMLElement>('[data-sent-summary]');
    const list = frag.querySelector('[data-sent-list]');
    const total = frag.querySelector('[data-sent-total]');
    chosen.forEach((p) => {
      const li = document.createElement('li');
      li.textContent = `${p.qty} × ${p.type}: ${money(p.qty * p.price)}`;
      list?.append(li);
    });
    if (total) total.textContent = money(chosen.reduce((n, p) => n + p.qty * p.price, 0));
    box?.removeAttribute('hidden');
  }

  status.append(frag);
  if (host === sheet) dialog?.setAttribute('aria-labelledby', 'fd-sent-title');
  host.scrollTop = 0;
  status.querySelector<HTMLElement>('[data-sent-close]')?.focus();
}

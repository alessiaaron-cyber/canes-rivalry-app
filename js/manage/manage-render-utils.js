window.CR = window.CR || {};

(() => {
  const CR = window.CR;
  const escapeHtml = CR.ui?.escapeHtml || ((value) => String(value ?? ''));

  /*!
   * @license Manage SVGs only: lucide-static 0.468.0 (plus, pencil, trash-2, arrow-left).
   * See THIRD_PARTY_NOTICES.md for sources.
   *
   * ISC License
   *
   * Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
   *
   * Permission to use, copy, modify, and/or distribute this software for any
   * purpose with or without fee is hereby granted, provided that the above
   * copyright notice and this permission notice appear in all copies.
   *
   * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
   * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
   * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
   * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
   * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
   * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
   * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
   *
   * The MIT License (MIT)
   *
   * Copyright (c) 2013-2023 Cole Bemis
   *
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, and to permit persons to whom the Software is
   * furnished to do so, subject to the following conditions:
   *
   * The above copyright notice and this permission notice shall be included in all
   * copies or substantial portions of the Software.
   *
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   * SOFTWARE.
   */
  function iconSvg(name) {
    const icons = {
      plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
      pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
      trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
      arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'
    };
    return `<svg class="cr-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.plus}</svg>`;
  }

  function iconButton({ icon, label, className = 'cr-icon-button--soft', attrs = '' }) {
    return `<button class="cr-icon-button ${className}" type="button" ${attrs} aria-label="${escapeHtml(label)}">${iconSvg(icon)}</button>`;
  }

  function renderActionRow({ title, meta, badge = '', attrs = '', actionsHtml = '', muted = false, chevron = false, tag = 'button' }) {
    const safeTag = tag === 'article' ? 'article' : 'button';
    const typeAttr = safeTag === 'button' ? 'type="button"' : '';
    const suffix = actionsHtml || (chevron ? '<span class="cr-action-chevron">›</span>' : '');
    return `<${safeTag} class="cr-action-row ${muted ? 'is-muted' : ''}" ${typeAttr} ${attrs}><div class="cr-action-copy"><strong class="${badge ? 'cr-action-title-badged' : ''}">${escapeHtml(title)}${badge ? `<span class="cr-pill cr-carryover">${escapeHtml(badge)}</span>` : ''}</strong>${meta ? `<span>${escapeHtml(meta)}</span>` : ''}</div>${suffix}</${safeTag}>`;
  }

  function renderToggleRow({ key, label, hint, checked }) {
    return `<button class="manage-toggle-row" type="button" data-manage-toggle="${escapeHtml(key)}" aria-pressed="${checked ? 'true' : 'false'}"><div class="manage-toggle-copy"><span class="manage-toggle-label">${escapeHtml(label)}</span>${hint ? `<span class="manage-toggle-hint">${escapeHtml(hint)}</span>` : ''}</div><span class="manage-switch ${checked ? 'is-on' : ''}" aria-hidden="true"><span class="manage-switch-knob"></span></span></button>`;
  }

  function renderPill(value, label, active, note) {
    return `<button class="manage-option-pill ${active ? 'is-active' : ''}" type="button" data-manage-stream-option="${escapeHtml(value)}" aria-pressed="${active ? 'true' : 'false'}"><span class="manage-option-pill-label">${escapeHtml(label)}</span>${note ? `<span class="manage-option-pill-note">${escapeHtml(note)}</span>` : ''}</button>`;
  }

  function renderHealthItem(label, value, tone = 'neutral') {
    return `<article class="manage-health-item"><div class="manage-health-topline"><span class="eyebrow">${escapeHtml(label)}</span><span class="cr-pill ${escapeHtml(tone)}">${escapeHtml(value)}</span></div></article>`;
  }

  function renderEditableMetaCard({ field, label, value }) {
    return `<button class="manage-meta-card manage-meta-button" type="button" data-manage-edit="${escapeHtml(field)}" aria-label="Edit ${escapeHtml(label)}"><span class="eyebrow">${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><span class="manage-meta-edit-hint cr-icon-button cr-icon-button--ghost" aria-hidden="true">${iconSvg('pencil')}</span></button>`;
  }

  function renderCardHeader(eyebrow, title, copy, badge, actionHtml = '') {
    const badgeHtml = badge ? `<span class="cr-pill ${escapeHtml(badge.className || 'neutral')}">${escapeHtml(badge.label || '')}</span>` : '';
    return `<div class="panel-header compact-header manage-card-header"><div class="manage-card-header-main"><div class="eyebrow">${escapeHtml(eyebrow)}</div><h2>${escapeHtml(title)}</h2></div><div class="cr-card-actions">${badgeHtml}${actionHtml}</div></div>${copy ? `<div class="manage-card-header-divider"></div><p class="manage-card-header-copy">${escapeHtml(copy)}</p>` : ''}`;
  }

  function renderSubviewHeader(label, title, copy) {
    return `<section class="panel-card cr-subpage-hero manage-subview-hero"><button class="cr-button back cr-back-button" type="button" data-manage-view="main">← Manage</button><span class="cr-pill neutral">${escapeHtml(label)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(copy)}</p></section>`;
  }

  function renderSheetHeader(eyebrow, title, copy, closeAttr) {
    return `<div class="gd-sheet-handle"></div><div class="manage-edit-header"><div><div class="eyebrow">${escapeHtml(eyebrow)}</div><h2>${escapeHtml(title)}</h2>${copy ? `<p>${escapeHtml(copy)}</p>` : ''}</div><button class="manage-edit-close" type="button" ${closeAttr} aria-label="Close">×</button></div>`;
  }

  CR.manageRenderUtils = {
    escapeHtml,
    iconSvg,
    iconButton,
    renderActionRow,
    renderToggleRow,
    renderPill,
    renderHealthItem,
    renderEditableMetaCard,
    renderCardHeader,
    renderSubviewHeader,
    renderSheetHeader
  };
})();
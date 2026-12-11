/** Line icons — 1.5px stroke, rounded caps, per the style guide. */
const A = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const icon = {
  search: `<svg width="22" height="22" ${A}><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>`,
  bag: `<svg width="22" height="22" ${A}><path d="M6 8h12l-1 12a2 2 0 0 1-2 1.8H9A2 2 0 0 1 7 20L6 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>`,
  menu: `<svg width="22" height="22" ${A}><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>`,
  close: `<svg width="22" height="22" ${A}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`,
  instagram: `<svg width="20" height="20" ${A}><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor"/></svg>`,
  tiktok: `<svg width="20" height="20" ${A}><path d="M14 4v9.5a4 4 0 1 1-4-4"/><path d="M14 5.5c.8 2 2.5 3.3 4.5 3.5"/></svg>`,
  whatsapp: `<svg width="20" height="20" ${A}><path d="M20 12a8 8 0 0 1-11.9 7L4 20l1.1-4A8 8 0 1 1 20 12Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5.6 0 1-.5.8-1l-1-1.2-1.6.5-1.9-1.9.5-1.6-1.2-1c-.5-.3-1 .1-1 .8Z" fill="currentColor" stroke="none"/></svg>`,
  facebook: `<svg width="20" height="20" ${A}><path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6H14v-6h2.5l.5-3.5h-3V8.5A.5.5 0 0 1 14.5 8Z" transform="translate(-.5 -.3) scale(.98)"/></svg>`,
  arrowUp: `<svg width="20" height="20" ${A}><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>`,
  truck: `<svg width="26" height="26" ${A}><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>`,
  leaf: `<svg width="26" height="26" ${A}><path d="M12 21c-4-3-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-3 8-7 11Z"/><path d="M12 21V10"/></svg>`,
  tag: `<svg width="26" height="26" ${A}><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 4v4l3-1.5L15 8V4"/></svg>`,
  heart: `<svg width="26" height="26" ${A}><path d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20Z"/></svg>`,
  sun: `<svg width="18" height="18" ${A}><circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>`,
  moon: `<svg width="18" height="18" ${A}><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/></svg>`,
};

/** The LAURA petal mark, redrawn from the logo so it scales and inherits colour. */
export const petalMark = `<svg class="petal" viewBox="0 0 40 30" fill="none" aria-hidden="true">
  <path d="M19 29c0-9-4.5-14-11-17.5C7.5 19 11 27 19 29Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M21 29c0-9 4.5-14 11-17.5C32.5 19 29 27 21 29Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`;

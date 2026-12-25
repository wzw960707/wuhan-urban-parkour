const art={
  pack:'<rect x="4" y="5" width="16" height="16" rx="5"/><path d="M9 5V3h6v2M7 19v-5h10v5M9 10l3-2 3 2"/>',
  tasks:'<path d="M10 6h10M10 12h10M10 18h10M3 5l1.5 2 3-4M3 11l1.5 2 3-4M3 17l1.5 2 3-4"/>',
  trophy:'<path d="M7 3h10v5c0 5-2 7-5 7s-5-2-5-7zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 3v5m-5 1h10"/>',
  flag:'<path d="M5 21V4c5-4 9 3 15 0v10c-6 4-11-4-15 0"/>',
  play:'<path fill="currentColor" stroke="none" d="M5 4.1Q5 1 8 2.6l13 7.8q2.6 1.6 0 3.2L8 21.4q-3 1.6-3-1.5z"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  gamepad:'<path d="M8 5h8c3 0 4 2 5 6l1 5c.6 3-2 4-4 2l-2-2H8l-2 2c-2 2-4.6 1-4-2l1-5c1-4 2-6 5-6Z"/><path d="M6 10.5h4M8 8.5v4M15 11.5h.1M17.5 9h.1"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  sunset:'<path d="M6 15a6 6 0 0 1 12 0M2 15h20M5 19h14M9 22h6M12 2v3m-8 1 2 2m12 0 2-2M1 11l2 .5m18 0 2-.5"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  rain:'<path d="M5 15a4 4 0 0 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 1 8M9 14l-1 4m5-4-2 8m6-8-1 4"/>',
  chevron:'<path d="M5 9l7 7 7-7"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  x:'<path d="m5 5 14 14M5 19 19 5"/>',
  bowl:'<path d="M2 12h20a10 9 0 0 1-20 0ZM6 21h12M8 9Q5 7 8 4m4 5q-3-2 0-6m4 6q-3-2 0-5"/>',
  restart:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  home:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  check:'<path d="m4 12 5 5L20 6"/>'
}
export const icon = name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[name]}</svg>`

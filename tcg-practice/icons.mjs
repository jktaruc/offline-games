const paths = {
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  mark: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1 1Q5 7 10 7L12 3L14 7Q19 7 23 1Q22 8 17 10L22 15L18 14L20 18L15 21L16 14L12 12L8 14L9 21L4 18L6 14L2 15L7 10Q2 8 1 1M8 10L12 11L16 10L12 9ZM9 15L12 16L15 15L14 20L12 23L10 20Z"/>',
  swords:
    '<path d="M3 3l4 1 13 14-2 2L4 7zM14 20l6-6M19 19l3 3M14 8l4-4 4-1-1 4-4 4M10 15l-4 5-2-2 4-5M4 14l6 6M5 19l-3 3"/>',
  shield: '<path d="M12 2l9 4v6q-1 6-9 10Q4 18 3 12V6zM12 6v11"/>',
  balance: '<path d="M12 2v19m-5 0h10M3 6l9-1 9 1M5 6L1 15h8zm14 0-4 9h8z"/>',
  cards: '<path d="M7 6h12v16H7zM4 17L2 3l12-1M13 11l2 3-2 3-2-3z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1z"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  spark: '<path fill="currentColor" d="M14 2L4 14h6l-1 8 11-13h-7z"/>',
  heart: '<path fill="currentColor" d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z"/>',
  eye: '<path d="M1 12Q12-4 23 12 12 28 1 12Z"/><circle cx="12" cy="12" r="3"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2q0-6 8-6t8 6v2z"/>',
  bot: '<rect x="3" y="6" width="18" height="14" rx="4"/><path d="M12 2v4M8 12v2m8-2v2M1 11v4m22-4v4"/>',
  tide: '<path d="M1 15q4-1 6-6t7-5q6 0 7 6-5-4-7 0t7 5M2 19q3-3 6-1t6 0 8 0"/>',
  ember: '<path d="M9 21Q0 17 7 9q0 4 3 3 4-4 1-10 8 4 6 12l3-3q3 8-5 10 1-3-2-6-5 5-4 6z"/>',
  log: '<path d="M6 4h14v16H6zM3 8h4m-4 8h4m4-7h5m-5 5h4"/>',
  shuffle: '<path d="M2 6h4c5 0 7 12 12 12h4m-4-4 4 4-4 4M2 18h4l3-3m5-6 4-3h4m-4-4 4 4-4 4"/>'
}
export const icon = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  paths[id] +
  '</svg>'

export function wordmark() {
  const ink = '#101b38'
  function type(text, y, x, size, width, fill) {
    const letters = `y="${y}" x="${x}" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs"`
    return `<text ${letters} transform="translate(0,7)" stroke="${ink}" stroke-width="19">${text}</text>
      <text ${letters} stroke="${ink}" stroke-width="17">${text}</text>
      <text ${letters} fill="${fill}" stroke="${ink}" stroke-width="4" paint-order="stroke fill">${text}</text>`
  }
  return `<svg class="wordmark" viewBox="0 0 580 276" role="img" aria-label="Super Saiyan Gogeta">
    <defs>
      <linearGradient id="gold" x1="0" x2=".05" y2="1">
        <stop stop-color="#fff999"/><stop offset=".14" stop-color="#ffe836"/>
        <stop offset=".5" stop-color="#ffc71a"/><stop offset=".52" stop-color="#ffac0a"/>
        <stop offset="1" stop-color="#ff5c16"/>
      </linearGradient>
      <linearGradient id="chrome" x1="0" x2="0" y2="1">
        <stop stop-color="#fff"/><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#c2e3fb"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-5 290 140)" stroke-linejoin="round" fill="${ink}">
      <path d="M36 29 148 61 119 20 191 48 488 64 575 26 539 95 575 82 525 152 546 161 482 224 461 261 427 226 113 227 61 249 62 220 0 211 54 191 28 187 73 136 1 74 83 95Z"/>
      <path stroke="${ink}" stroke-width="6" fill="#ffcf1d" d="M43 37 115 70 78 72 113 121 17 77 79 94Z M537 33 505 100 552 77 488 184 506 126 470 146Z"/>
      <path fill="#ff6521" d="M15 200 146 171 508 190 562 155 496 216 507 212 476 232 185 235 40 243 103 222Z"/>
      <path fill="${ink}" d="M41 210 154 198 510 190 485 225 84 235 153 213Z"/>
      <g font-family="Bangers,Impact,sans-serif" text-anchor="middle">
        ${type('SUPER SAIYAN',96,304,96,386,'url(#chrome)')}
        ${type('GOGETA',219,274,178,448,'url(#gold)')}
      </g>
      <path fill="#fff" d="m483 133 4 17 17 3-17 3-4 17-3-17-17-3 17-3zM143 20l3 11 11 3-11 2-3 13-3-13-12-2 12-3z"/>
    </g>
  </svg>`
}

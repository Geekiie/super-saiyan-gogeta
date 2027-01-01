// Only consumers with an asynchronous loading path may be omitted at boot.
export function isRecording(name) {
  return name === 'audio/latch.json' || name === 'audio/alder.json' || name === 'audio/dunlin.json' ||
    /^haven\/music\/[\w-]+\.json$/.test(name)
}

export function initialGame(game) {
  if (!game.dev) return game
  const sources = Object.fromEntries(Object.entries(game.sources).filter(([name]) => !isRecording(name)))
  return { ...game, sources }
}

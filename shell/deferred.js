// Only consumers with an asynchronous loading path may be omitted at boot.
export function isRecording(name) {
  return /^audio\/(alder|dunlin|dry|latch)\.json$/.test(name) ||
    /^haven\/music\/[\w-]+\.json$/.test(name)
}

export function initialGame(game) {
  if (!game.dev && game.streaming !== true) return game
  const sources = Object.fromEntries(Object.entries(game.sources).filter(([name]) => !isRecording(name)))
  return { ...game, sources }
}

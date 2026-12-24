// Decode local clips once. Unlock playback from the Start/Resume gesture.
export function sound(settings) {
  let ctx
  const buffers = {},
    last = {}
  async function enable() {
    if (!settings.audio || !window.AudioContext) return
    if (ctx) {
      await ctx.resume()
      return
    }
    ctx = new AudioContext()
    await ctx.resume()
    await Promise.all(
      ['splat', 'cheer'].map(async (name) => {
        const response = await fetch('./assets/' + name + '.mp3')
        buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer())
      }),
    )
  }
  function play(name) {
    if (
      !settings.audio ||
      !buffers[name] ||
      ctx.currentTime - last[name] < (name === 'splat' ? 0.23 : 2.6)
    )
      return
    last[name] = ctx.currentTime
    const source = ctx.createBufferSource(),
      volume = ctx.createGain()
    volume.gain.value = name === 'splat' ? 0.44 : 0.28
    source.buffer = buffers[name]
    source.connect(volume).connect(ctx.destination)
    source.start()
  }
  return {
    enable: () => enable().catch(() => {}),
    play,
    pause: () => ctx?.suspend().catch(() => {}),
  }
}

// playing an example and recording the learner, one at a time.
//
// ios plays through the (quiet) earpiece whenever the session allows recording,
// so recording is only allowed while the mic is actually open. plain playback otherwise
import { AudioModule, createAudioPlayer, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { AUDIO } from '../pack/audio'
import type { Level } from './session'

let generation = 0
let current: AudioPlayer | null = null

/** a pack key ("w-kato-0") or a file/http uri */
function source(audio: string): number | { uri: string } {
  return AUDIO[audio] ?? { uri: audio }
}

/** stops whatever is playing, anything waiting on it gets `false` */
export function stopPlayback() {
  generation++
  try { current?.pause(); current?.remove() } catch {}
  current = null
}

export interface PlayOptions {
  rate?: number
  /** start this many secs in (the learners take skips its leading silence) */
  from?: number
  /** stop this many secs in */
  to?: number
  /** 0-1 while it plays */
  onProgress?: (fraction: number) => void
}

/** plays to the end. true if it finished, false if it got stopped */
export function play(audio: string, opts: PlayOptions = {}): Promise<boolean> {
  stopPlayback()
  const mine = ++generation
  return new Promise((resolve) => {
    let done = false
    let started = false
    const player = createAudioPlayer(source(audio), { updateInterval: 40 })
    current = player
    const finish = (ok: boolean) => {
      if (done) return
      done = true
      clearTimeout(guard)
      sub.remove()
      try { player.pause(); player.remove() } catch {}
      if (current === player) current = null
      opts.onProgress?.(ok ? 1 : 0)
      resolve(ok && mine === generation)
    }
    // a file that never loads shouldnt hang teh round
    let guard = setTimeout(() => finish(false), 8000)
    const sub = player.addListener('playbackStatusUpdate', (st) => {
      if (mine !== generation) return finish(false)
      const from = opts.from ?? 0
      const end = opts.to ?? st.duration
      if (!started && st.isLoaded) {
        started = true
        // loaded: swap the load timeout for a backstop in case didJustFinish never fires
        clearTimeout(guard)
        guard = setTimeout(() => finish(true), (Math.max(0.2, end - from) / (opts.rate ?? 1)) * 1000 + 1500)
        ;(async () => {
          try {
            if (opts.rate && opts.rate !== 1) { player.shouldCorrectPitch = true; player.setPlaybackRate(opts.rate) }
            if (from > 0) await player.seekTo(from)
            player.play()
          } catch { finish(false) }
        })()
        return
      }
      if (!started) return
      if (end > from) opts.onProgress?.(Math.min(1, Math.max(0, (st.currentTime - from) / (end - from))))
      if (st.didJustFinish || (opts.to != null && st.currentTime >= opts.to)) finish(true)
    })
  })
}

export async function playbackMode() {
  await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {})
}

export async function micAllowed(): Promise<boolean> {
  const p = await requestRecordingPermissionsAsync().catch(() => null)
  return !!p?.granted
}

export interface Take {
  uri: string
  sec: number
  levels: Level[]
}

const OPTIONS = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, isMeteringEnabled: true }
let recorder: InstanceType<typeof AudioModule.AudioRecorder> | null = null

/**
 * opens the mic until `shouldStop(levels, secs)` says so or `stop()` is called.
 * `onLevel` gets every metered level, ~20/s
 */
export function record(shouldStop: (levels: Level[], sec: number) => boolean, onLevel?: (levels: Level[], sec: number) => void): { done: Promise<Take | null>; stop: () => void } {
  let stopNow = false
  const done = (async (): Promise<Take | null> => {
    stopPlayback()
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      recorder ??= new AudioModule.AudioRecorder(OPTIONS)
      await recorder.prepareToRecordAsync(OPTIONS)
      recorder.record()
      const t0 = Date.now()
      const levels: Level[] = []
      await new Promise<void>((resolve) => {
        const id = setInterval(() => {
          const sec = (Date.now() - t0) / 1000
          const st = recorder!.getStatus()
          if (typeof st.metering === 'number') levels.push({ t: sec, db: st.metering })
          onLevel?.(levels, sec)
          if (stopNow || shouldStop(levels, sec)) { clearInterval(id); resolve() }
        }, 50)
      })
      const sec = (Date.now() - t0) / 1000
      await recorder.stop()
      const uri = recorder.uri
      await playbackMode()
      return uri ? { uri, sec, levels } : null
    } catch (e) {
      console.warn('record', e)
      try { await recorder?.stop() } catch {}
      await playbackMode()
      return null
    }
  })()
  return { done, stop: () => { stopNow = true } }
}

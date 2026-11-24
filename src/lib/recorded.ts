// a human recording for any word the learner types, if one exists. recorded.json indexes
// every esperanto recording in the lingua libre collection on wikimedia commons;
// a file gets downlaoded on first use and then stays on the phone
import * as FileSystem from 'expo-file-system/legacy'
import index from '../pack/recorded.json'
import type { Voice } from './types'

// a speaker index, or [speaker index, the word as the file spells it] when that differs (capitals mostly)
type Entry = number | [number, string]
const WORDS = index.words as unknown as Record<string, Entry[]>
const SPEAKERS = index.speakers as string[]

const DIR = FileSystem.cacheDirectory + 'commons/'
const UA = 'EsperantoPrononco/1.0 (https://github.com/Reelang/esperanto-prononco)'

export function isRecorded(key: string): boolean {
  return !!WORDS[key]
}

/** commons file names (w/o "File:") for a word, best voice first */
export function recordingFiles(key: string): { speaker: string; file: string }[] {
  return (WORDS[key] ?? []).map((e) => {
    const [s, spelt] = typeof e === 'number' ? [e, key] : e
    const speaker = SPEAKERS[s]!
    return { speaker, file: `LL-Q143 (epo)-${speaker}-${spelt}.wav` }
  })
}

/** the word's recording as a playable voice, downloaded if needed. null if there's none or no connection */
export async function fetchVoice(key: string): Promise<Voice | null> {
  const f = recordingFiles(key)[0]
  if (!f) return null
  const local = DIR + encodeURIComponent(f.file)
  try {
    const info = await FileSystem.getInfoAsync(local)
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => {})
      const r = await FileSystem.downloadAsync('https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f.file), local, { headers: { 'User-Agent': UA } })
      if (r.status !== 200) { await FileSystem.deleteAsync(local, { idempotent: true }); return null }
    }
    // real length isnt known w/o decoding it. 1.2s is about a word, only used for the mic limit
    return { audio: local, speaker: f.speaker, sec: 1.2, peaks: [] }
  } catch {
    return null
  }
}

// the pack as the app uses it: lessons from pack.json, each word w/ its video from clips.json.
// clips.json comes from scripts/find-clips.mjs (reelang's public api), hand edits are fine too
import type { Clip, Pack } from '../lib/types'
import clipsJson from './clips.json'
import packJson from './pack.json'

const clips = clipsJson as Record<string, Clip>
const raw = packJson as unknown as Pack

export const pack: Pack = {
  ...raw,
  lessons: raw.lessons.map((l) => ({ ...l, words: l.words.map((w) => ({ ...w, clip: clips[w.eo] ?? null })) })),
}

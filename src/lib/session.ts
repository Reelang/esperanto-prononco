// a practice round + the timing of one turn at the mic. all pure, all tested
import type { Item, Lesson } from './types'

/** a lesson's round: its words, then its sentences */
export function lessonItems(lesson: Lesson): Item[] {
  return [
    ...lesson.words.map((w): Item => ({ id: `${lesson.id}/w/${w.eo}`, kind: 'word', eo: w.eo, en: w.en, voices: w.voices, clip: w.clip })),
    ...lesson.sentences.map((s): Item => ({ id: `${lesson.id}/s/${s.id}`, kind: 'sentence', eo: s.eo, en: s.en, voices: [{ audio: s.audio, speaker: s.speaker, sec: s.sec, peaks: s.peaks }], clip: null })),
  ]
}

/** how many of a lesson's items were said at least once */
export function lessonProgress(lesson: Lesson, done: Record<string, number>): { done: number; total: number } {
  const items = lessonItems(lesson)
  return { done: items.filter((i) => (done[i.id] ?? 0) > 0).length, total: items.length }
}

/** first lesson w/ something unsaid left, else the first one */
export function nextLesson(lessons: Lesson[], done: Record<string, number>): Lesson | undefined {
  return lessons.find((l) => { const p = lessonProgress(l, done); return p.done < p.total }) ?? lessons[0]
}

/** max time the mic stays open for an example of `modelSec`. leaves room to start late
 *  and talk slower than the example, never under 2s */
export function recordLimit(modelSec: number): number {
  return Math.max(2, +(modelSec * 1.5 + 1).toFixed(2))
}

/** above this (dBFS, as the recorder meters it) counts as the leanrer talking */
export const SPEECH_DB = -32
/** this much quiet after speech ends the turn */
export const TRAILING_SILENCE_SEC = 0.9

export interface Level {
  /** secs since recording started */
  t: number
  db: number
}

/** where the speech starts and ends in a take, null if nothing was said */
export function speechBounds(levels: Level[]): { start: number; end: number } | null {
  const loud = levels.filter((l) => l.db > SPEECH_DB)
  if (!loud.length) return null
  return { start: loud[0]!.t, end: loud[loud.length - 1]!.t }
}

/** true once the learner spoke and then was quiet for TRAILING_SILENCE_SEC */
export function turnIsOver(levels: Level[], now: number): boolean {
  const b = speechBounds(levels)
  return !!b && b.end - b.start >= 0.15 && now - b.end >= TRAILING_SILENCE_SEC
}

/** a take's levels as `bars` bars (0-100), cut down to the speech */
export function levelBars(levels: Level[], bars = 48): number[] {
  const b = speechBounds(levels)
  if (!b) return []
  const from = Math.max(0, b.start - 0.1), to = b.end + 0.1, span = Math.max(0.05, to - from)
  const out = new Array<number>(bars).fill(0)
  for (const l of levels) {
    if (l.t < from || l.t > to) continue
    const i = Math.min(bars - 1, Math.floor(((l.t - from) / span) * bars))
    // -50dB and below = nothing, -5dB = full
    out[i] = Math.max(out[i]!, Math.round(Math.min(1, Math.max(0, (l.db + 50) / 45)) * 100))
  }
  // empty bars copy their neighbour so short words dont get gaps
  for (let i = 1; i < bars; i++) if (out[i] === 0) out[i] = out[i - 1]!
  return out
}

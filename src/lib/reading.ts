// reading a whole text out loud: a person's recording for every word that has one,
// the computer voice (lib/voice) for the bits inbetween
import type { Token } from './phonetics'

export interface Stretch {
  kind: 'person' | 'computer'
  /** what to say: one recorded word, or a run of unrecorded ones */
  text: string
  /** the recorded word's key, empty for the computer voice */
  key: string
  /** indexes into the token list, to mark what's being said */
  tokens: number[]
  /** silence after it in ms. longer at a comma, longest at a full stop */
  pause: number
}

const WORD_GAP = 40
const COMMA = 260
const STOP = 480

function pauseFor(between: string): number {
  if (/[.!?…\n]/.test(between)) return STOP
  if (/[,;:—–()]/.test(between)) return COMMA
  return WORD_GAP
}

/**
 * the text as stretches to play in order. unrecorded words w/ only a space b/w them
 * become one stretch, so the computer voice says them in one go
 */
export function readingPlan(tokens: Token[], isRecorded: (key: string) => boolean): Stretch[] {
  const out: Stretch[] = []
  let between = ''
  tokens.forEach((t, i) => {
    if (!t.word) { between += t.raw; return }
    const last = out[out.length - 1]
    if (last) last.pause = pauseFor(between)
    const person = !t.word.foreign && isRecorded(t.word.key)
    if (!person && last && last.kind === 'computer' && last.pause === WORD_GAP) {
      last.text += ' ' + t.word.text
      last.tokens.push(i)
    } else {
      out.push({ kind: person ? 'person' : 'computer', text: t.word.text, key: person ? t.word.key : '', tokens: [i], pause: WORD_GAP })
    }
    between = ''
  })
  const last = out[out.length - 1]
  if (last) last.pause = 0
  return out
}

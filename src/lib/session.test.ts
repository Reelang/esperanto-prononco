import { describe, expect, it } from 'vitest'
import { lessonItems, lessonProgress, levelBars, nextLesson, recordLimit, speechBounds, turnIsOver, type Level } from './session'
import type { Lesson } from './types'

const voice = { audio: 'a', speaker: 'x', sec: 1, peaks: [] }
const lesson = (id: string): Lesson => ({
  id, letter: 'c', title: '', note: '',
  words: [{ eo: 'cent', en: 'hundred', voices: [voice], clip: null }, { eo: 'paco', en: 'peace', voices: [voice], clip: null }],
  sentences: [{ id: 7, eo: 'Ni dancas.', en: 'We dance.', ...voice }],
})

describe('lesson rounds', () => {
  it('words first, then sentences', () => expect(lessonItems(lesson('c')).map((i) => i.id)).toEqual(['c/w/cent', 'c/w/paco', 'c/s/7']))
  it('counts what has been said', () => expect(lessonProgress(lesson('c'), { 'c/w/cent': 2, 'x/w/cent': 1 })).toEqual({ done: 1, total: 3 }))
  it('opens the first unfinished lesson', () => {
    const ls = [lesson('a'), lesson('b')]
    expect(nextLesson(ls, { 'a/w/cent': 1, 'a/w/paco': 1, 'a/s/7': 1 })!.id).toBe('b')
    expect(nextLesson(ls, {})!.id).toBe('a')
  })
})

describe('a turn at the microphone', () => {
  const quiet = (from: number, to: number): Level[] => Array.from({ length: Math.round((to - from) / 0.05) }, (_, i) => ({ t: +(from + i * 0.05).toFixed(2), db: -60 }))
  const loud = (from: number, to: number): Level[] => quiet(from, to).map((l) => ({ ...l, db: -15 }))
  it('gives a short word two seconds and a sentence room to be slower', () => {
    expect(recordLimit(0.6)).toBe(2)
    expect(recordLimit(3)).toBe(5.5)
  })
  it('finds the speech', () => {
    const b = speechBounds([...quiet(0, 0.4), ...loud(0.4, 1), ...quiet(1, 1.5)])!
    expect(b.start).toBeCloseTo(0.4)
    expect(b.end).toBeCloseTo(0.95)
    expect(speechBounds(quiet(0, 2))).toBeNull()
  })
  it('ends once the learner has gone quiet, never before they spoke', () => {
    const l = [...quiet(0, 0.4), ...loud(0.4, 1)]
    expect(turnIsOver(quiet(0, 3), 3)).toBe(false)
    expect(turnIsOver(l, 1.3)).toBe(false)
    expect(turnIsOver(l, 1.9)).toBe(true)
  })
  it('draws the speech as bars with no gaps', () => {
    const bars = levelBars([...quiet(0, 0.4), ...loud(0.4, 1), ...quiet(1, 1.5)], 12)
    expect(bars).toHaveLength(12)
    expect(Math.max(...bars)).toBeGreaterThan(70)
    expect(levelBars(quiet(0, 1))).toEqual([])
  })
})

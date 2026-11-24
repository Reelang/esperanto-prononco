import { describe, expect, it } from 'vitest'
import { tokenize } from './phonetics'
import { readingPlan } from './reading'

const recorded = new Set(['mi', 'kato', 'bela'])
const plan = (s: string) => readingPlan(tokenize(s), (k) => recorded.has(k))

describe('readingPlan', () => {
  it('uses a person for recorded words and the computer for the rest', () => {
    expect(plan('mi parolos').map((s) => [s.kind, s.text])).toEqual([['person', 'mi'], ['computer', 'parolos']])
  })
  it('says neighbouring unrecorded words in one breath', () => {
    const p = plan('mi parolos rapide kato')
    expect(p.map((s) => s.text)).toEqual(['mi', 'parolos rapide', 'kato'])
    expect(p[1]!.tokens).toEqual([2, 4])
  })
  it('does not join across punctuation', () => {
    expect(plan('parolos, rapide').map((s) => s.text)).toEqual(['parolos', 'rapide'])
  })
  it('pauses longer at a comma and longest at a full stop, and not at the end', () => {
    const p = plan('Mi, kato. Bela kato.')
    expect(p[0]!.pause).toBeGreaterThan(p[2]!.pause)
    expect(p[1]!.pause).toBeGreaterThan(p[0]!.pause)
    expect(p[3]!.pause).toBe(0)
  })
  it('gives foreign names to the computer voice even when a recording matches', () => {
    const p = readingPlan(tokenize('Wendy'), () => true)
    expect(p[0]!.kind).toBe('computer')
  })
  it('is empty for a text without words', () => {
    expect(plan(' … ')).toEqual([])
  })
})

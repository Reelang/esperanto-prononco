import { describe, expect, it } from 'vitest'
import { polishIpa, textToPolish, toPolish } from './polish'

describe('toPolish', () => {
  it('writes the hat letters as Polish writes those sounds', () => {
    expect(toPolish('ĉokolado')).toBe('czokolado')
    expect(toPolish('ĝardeno')).toBe('dżardeno')
    expect(toPolish('ĥoro')).toBe('choro')
    expect(toPolish('ĵaŭdo')).toBe('żałdo')
    expect(toPolish('ŝi')).toBe('szi')
    expect(toPolish('vespere')).toBe('wespere')
  })
  it('keeps i a syllable of its own before a vowel', () => {
    expect(toPolish('familio')).toBe('familijo')
    expect(toPolish('ĉiuj')).toBe('czijuj')
    expect(toPolish('kiam')).toBe('kijam')
  })
  it('leaves letters that already match', () => {
    expect(toPolish('edzo')).toBe('edzo')
    expect(toPolish('cent')).toBe('cent')
    expect(toPolish('kaj')).toBe('kaj')
  })
  it('accepts the x-system and capitals', () => {
    expect(toPolish('Cxu')).toBe('czu')
  })
  it('leaves a foreign name as typed', () => {
    expect(toPolish('Wendy')).toBe('Wendy')
  })
})

describe('textToPolish', () => {
  it('respells each word and keeps the punctuation', () => {
    expect(textToPolish('parolos rapide, ĉu ne?')).toBe('parolos rapide, czu ne?')
  })
})

describe('polishIpa', () => {
  it('keeps the stress mark and uses the Polish symbols', () => {
    expect(polishIpa('ĉokolado')).toBe('t͡ʂɔkɔˈladɔ')
    expect(polishIpa('ĵaŭdo')).toBe('ˈʐawdɔ')
    expect(polishIpa('horo')).toBe('ˈxɔrɔ')
  })
  it('keeps s hard before i, which the spelling cannot', () => {
    expect(polishIpa('sinjoro')).toBe('sinˈjɔrɔ')
  })
})

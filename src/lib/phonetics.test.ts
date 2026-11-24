import { describe, expect, it } from 'vitest'
import { analyze, hintLocale, ipa, normalize, respell, syllables, tokenize } from './phonetics'

describe('normalize', () => {
  it('writes the x-system out', () => {
    expect(normalize('CXokolado')).toBe('ĉokolado')
    expect(normalize('ankaux gxardeno sxi jxauxdo hxoro')).toBe('ankaŭ ĝardeno ŝi ĵaŭdo ĥoro')
  })
})

describe('syllables', () => {
  const cases: [string, string][] = [
    ['saluton', 'sa-lu-ton'],
    ['ĉokolado', 'ĉo-ko-la-do'],
    ['ĝardeno', 'ĝar-de-no'],
    ['amikoj', 'a-mi-koj'],
    ['ankaŭ', 'an-kaŭ'],
    ['patro', 'pa-tro'],
    ['lingvo', 'lin-gvo'],
    ['varma', 'var-ma'],
    ['krajono', 'kra-jo-no'],
    ['hodiaŭ', 'ho-di-aŭ'],
    ['Eŭropo', 'eŭ-ro-po'],
    ['familio', 'fa-mi-li-o'],
    ['scii', 'sci-i'],
    ['dankon', 'dan-kon'],
    ['Esperanto', 'es-pe-ran-to'],
    ['ekzemple', 'ek-zem-ple'],
    ['instruisto', 'in-stru-is-to'],
    ['kaj', 'kaj'],
    ['mi', 'mi'],
    ['naŭa', 'naŭ-a'],
    ['plej', 'plej'],
    ['rajto', 'raj-to'],
    ['aŭskulti', 'aŭs-kul-ti'],
    ['ekster', 'ek-ster'],
    ['majstro', 'maj-stro'],
  ]
  for (const [w, s] of cases) it(w, () => expect(syllables(w).join('-')).toBe(s))
})

describe('ipa', () => {
  it('marks the second-to-last syllable', () => {
    expect(ipa('saluton')).toBe('saˈluton')
    expect(ipa('ĉokolado')).toBe('t͡ʃokoˈlado')
    expect(ipa('ĝardeno')).toBe('d͡ʒarˈdeno')
    expect(ipa('amikoj')).toBe('aˈmikoj')
    expect(ipa('ankaŭ')).toBe('ˈankaw')
    expect(ipa('familio')).toBe('famiˈlio')
  })
  it('leaves a one-syllable word unmarked', () => expect(ipa('kaj')).toBe('kaj'))
})

describe('respell', () => {
  it('English', () => {
    expect(respell('saluton', 'en')).toBe('sah-LOO-tohn')
    expect(respell('ĝardeno', 'en')).toBe('jahr-DEH-noh')
  })
  it('German', () => {
    expect(respell('ĉokolado', 'de')).toBe('tscho-ko-LA-do')
    expect(respell('ĝardeno', 'de')).toBe('dschar-DE-no')
    expect(respell('saluton', 'de')).toBe('ßa-LU-ton')
  })
  it('falls back to English', () => expect(hintLocale('ja-JP')).toBe('en'))
})

describe('tokenize', () => {
  it('keeps punctuation between the words', () => {
    const t = tokenize('Saluton! Mi estas Toby, kaj hodiaŭ…')
    expect(t.filter((x) => x.word).map((x) => x.word!.key)).toEqual(['saluton', 'mi', 'estas', 'tobj', 'kaj', 'hodiaŭ'])
    expect(t.map((x) => x.raw).join('')).toBe('Saluton! Mi estas Toby, kaj hodiaŭ…')
  })
  it("keeps an elided article with its apostrophe", () => {
    expect(tokenize("l' amiko").filter((x) => x.word).map((x) => x.raw)).toEqual(["l'", 'amiko'])
  })
  it('keeps capitals for showing', () => {
    expect(analyze('Tomo').shown).toEqual(['To', 'mo'])
    expect(analyze('Ĝardeno').shown).toEqual(['Ĝar', 'de', 'no'])
    expect(analyze('CXokolado').shown).toEqual(['ĉo', 'ko', 'la', 'do'])
  })
  it('shows a foreign name as typed', () => expect(analyze('Toby')).toMatchObject({ shown: ['Toby'], stress: -1, foreign: true }))
  it('analyzes', () => expect(analyze('Dankon')).toMatchObject({ key: 'dankon', stress: 0, syllables: ['dan', 'kon'] }))
})

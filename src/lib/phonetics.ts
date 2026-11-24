// esperanto spelling -> sounds, purley by rule. one letter is one sound and stress is always
// on the second to last vowel, so no dictionary and no model needed: any word gets its
// syllables, stressed syllable, ipa and a respelling for the reader's own language.
//
// scripts/check-phonetics.mjs holds this against espeak ng's esperanto voice

export const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])

/** ipa for each of the 28 letters */
export const IPA: Readonly<Record<string, string>> = {
  a: 'a', b: 'b', c: 't͡s', ĉ: 't͡ʃ', d: 'd', e: 'e', f: 'f', g: 'ɡ', ĝ: 'd͡ʒ', h: 'h', ĥ: 'x', i: 'i', j: 'j', ĵ: 'ʒ',
  k: 'k', l: 'l', m: 'm', n: 'n', o: 'o', p: 'p', r: 'r', s: 's', ŝ: 'ʃ', t: 't', u: 'u', ŭ: 'w', v: 'v', z: 'z',
}

/** letters outside the alphabet that show up in names, read the nearest way */
const FOREIGN: Readonly<Record<string, string>> = { q: 'k', w: 'v', x: 'ks', y: 'j' }

const X_SYSTEM: Readonly<Record<string, string>> = { cx: 'ĉ', gx: 'ĝ', hx: 'ĥ', jx: 'ĵ', sx: 'ŝ', ux: 'ŭ' }

/**
 * lower case, x-system (cx gx hx jx sx ux) turned into the real letters. au/eu typed for
 * aŭ/eŭ are left alone: both are real words ("balau" vs "balaŭ"), guessing would be wrong half the time
 */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[cghjsu]x/g, (m) => X_SYSTEM[m]!)
}

/** just the letters (elision apostrophes and hyphens dropped) */
export function letters(word: string): string[] {
  const out: string[] = []
  for (const ch of normalize(word)) {
    if (IPA[ch]) out.push(ch)
    else if (FOREIGN[ch]) out.push(...FOREIGN[ch]!)
  }
  return out
}

// consonant pairs that can start a syllable. a cluster b/w two vowels gives the next
// syllable the longest tail thats in here: pa-tro, lin-gvo, but var-ma
const ONSETS = new Set([
  'bl', 'br', 'dr', 'fl', 'fr', 'gl', 'gr', 'kl', 'kr', 'pl', 'pr', 'tr', 'vr', 'ŝr',
  'kv', 'gv', 'sv', 'ŝv', 'dv', 'tv',
  'sk', 'sp', 'st', 'ŝp', 'ŝt', 'sc', 'sf', 'sl', 'sm', 'sn', 'ŝl', 'ŝm', 'ŝn',
  'kn', 'gn', 'pn', 'ps', 'ks',
])
const TRIPLE_ONSETS = new Set(['skr', 'spr', 'str', 'ŝpr', 'ŝtr', 'skl', 'spl', 'skv'])

/** splits a word into syllables. one per vowel; j and ŭ after a vowel close it (kaj, an-kaŭ),
 *  j between two vowels opens the next one (kra-jo-no) */
export function syllables(word: string): string[] {
  const ls = letters(word)
  const nuclei = ls.map((l, i) => (VOWELS.has(l) ? i : -1)).filter((i) => i >= 0)
  if (nuclei.length <= 1) return ls.length ? [ls.join('')] : []
  const cuts: number[] = [] // where each later syllable starts
  for (let n = 0; n < nuclei.length - 1; n++) {
    const from = nuclei[n]! + 1
    const to = nuclei[n + 1]! // consonants are ls[from..to)
    let cluster = ls.slice(from, to)
    let start = from
    // a glide right after the vowel stays with it, unless its the only consonant before the next vowel
    if (cluster.length > 1 && (cluster[0] === 'j' || cluster[0] === 'ŭ')) {
      start++
      cluster = cluster.slice(1)
    } else if (cluster.length === 1 && cluster[0] === 'ŭ') {
      cuts.push(to)
      continue
    }
    let keep = Math.min(1, cluster.length)
    if (cluster.length >= 3 && TRIPLE_ONSETS.has(cluster.slice(-3).join(''))) keep = 3
    else if (cluster.length >= 2 && ONSETS.has(cluster.slice(-2).join(''))) {
      // s + consonant right after a vowel gets split (es-pe-ran-to, is-to), after another consonant it stays together (ek-ster)
      keep = cluster.length === 2 && (cluster[0] === 's' || cluster[0] === 'ŝ') ? 1 : 2
    }
    cuts.push(start + cluster.length - keep)
  }
  const out: string[] = []
  let prev = 0
  for (const c of cuts) {
    out.push(ls.slice(prev, c).join(''))
    prev = c
  }
  out.push(ls.slice(prev).join(''))
  return out
}

/** index of the stressed syllable = second to last. -1 for one-syllable words */
export function stressIndex(syls: string[]): number {
  return syls.length >= 2 ? syls.length - 2 : -1
}

/** ipa for a word, stress mark before the stressed syllable: /saˈluton/ */
export function ipa(word: string): string {
  const syls = syllables(word)
  const stress = stressIndex(syls)
  return syls.map((s, i) => (i === stress ? 'ˈ' : '') + [...s].map((l) => IPA[l] ?? '').join('')).join('')
}

export type HintLocale = 'en' | 'de' | 'es' | 'fr' | 'nl'

// how each sound is best spelt for a reader of that language. a rough aid next to the ipa
// and the recording, not a replacment for them
const RESPELL: Readonly<Record<HintLocale, Readonly<Record<string, string>>>> = {
  en: { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo', c: 'ts', ĉ: 'ch', ĝ: 'j', ĥ: 'kh', j: 'y', ĵ: 'zh', ŝ: 'sh', ŭ: 'w', g: 'g' },
  de: { c: 'z', ĉ: 'tsch', ĝ: 'dsch', ĥ: 'ch', ĵ: 'sch', ŝ: 'sch', ŭ: 'u', v: 'w', z: 's', s: 'ß' },
  es: { c: 'ts', ĉ: 'ch', ĝ: 'dch', ĥ: 'j', j: 'y', ĵ: 'll', ŝ: 'sh', ŭ: 'u', h: 'h', v: 'v', z: 'z' },
  fr: { c: 'ts', ĉ: 'tch', ĝ: 'dj', ĥ: 'kh', j: 'y', ĵ: 'j', ŝ: 'ch', ŭ: 'ou', u: 'ou', e: 'é', g: 'g', s: 'ss' },
  nl: { c: 'ts', ĉ: 'tsj', ĝ: 'dzj', ĥ: 'ch', ĵ: 'zj', ŝ: 'sj', ŭ: 'w', u: 'oe', g: 'gk', v: 'v' },
}

export function hintLocale(tag: string | null | undefined): HintLocale {
  const base = (tag || '').toLowerCase().split(/[-_]/)[0] as HintLocale
  return base in RESPELL ? base : 'en'
}

/** "sa-LU-ton": syllables respelled for the reader, stressed one in caps */
export function respell(word: string, locale: HintLocale = 'en'): string {
  const map = RESPELL[locale]
  const syls = syllables(word)
  const stress = stressIndex(syls)
  return syls
    .map((s, i) => {
      const r = [...s].map((l) => map[l] ?? l).join('')
      return i === stress ? r.toUpperCase() : r
    })
    .join('-')
}

export interface WordSounds {
  /** as typed, w/o punctuation */
  text: string
  /** normalized letters joined, the key for a recording */
  key: string
  syllables: string[]
  /** the syllables as typed (capitals kept), for display */
  shown: string[]
  stress: number
  ipa: string
  /** has a letter eo doesn't use (q w x y) so it's a foreign name, shown as typed */
  foreign: boolean
}

/** the syllables cut out of the word as typed. falls back to the plain ones when typed
 *  letters dont map 1:1 (x-system, foreign letters) */
function shownSyllables(word: string, syls: string[]): string[] {
  const typed = [...word.normalize('NFC')].filter((ch) => IPA[ch.toLowerCase()])
  if (typed.length !== syls.join('').length || typed.join('').toLowerCase() !== syls.join('')) return syls
  let at = 0
  return syls.map((s) => typed.slice(at, (at += [...s].length)).join(''))
}

export function analyze(word: string): WordSounds {
  const syls = syllables(word)
  const foreign = [...normalize(word)].some((ch) => FOREIGN[ch])
  return { text: word, key: letters(word).join(''), syllables: syls, shown: foreign ? [word] : shownSyllables(word, syls), stress: foreign ? -1 : stressIndex(syls), ipa: ipa(word), foreign }
}

export interface Token {
  /** the raw bit of text */
  raw: string
  /** set when it's a word */
  word?: WordSounds
}

const WORD_RE = /[\p{L}]+(?:['’\-][\p{L}]+)*['’]?/gu

/** a text as words + the punctuation/space in between, in order */
export function tokenize(text: string): Token[] {
  const out: Token[] = []
  let last = 0
  for (const m of text.matchAll(WORD_RE)) {
    const i = m.index!
    if (i > last) out.push({ raw: text.slice(last, i) })
    out.push({ raw: m[0], word: analyze(m[0]) })
    last = i + m[0].length
  }
  if (last < text.length) out.push({ raw: text.slice(last) })
  return out
}

/** letters a learner has to learn from scratch, to mark them in a word */
export const SPECIAL = new Set(['c', 'ĉ', 'ĝ', 'ĥ', 'j', 'ĵ', 'ŝ', 'ŭ', 'r'])

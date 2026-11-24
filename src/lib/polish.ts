// esperanto respelled the way polish writes the same sounds, so a polish tts voice can read
// a word nobody recorded. polish has every eo consonant and also stresses the second to last
// sylable. still best effort: a polish voice softens s/z/c before i, unvoices a final
// b d g v z, and says h like ĥ
import { analyze, ipa, letters, tokenize } from './phonetics'

const PL: Readonly<Record<string, string>> = { ĉ: 'cz', ĝ: 'dż', ĥ: 'ch', ĵ: 'ż', ŝ: 'sz', ŭ: 'ł', v: 'w' }
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])

/** one word in polish spelling, "ĉiuj" -> "czijuj". foreign names stay as typed */
export function toPolish(word: string): string {
  if (analyze(word).foreign) return word
  const ls = letters(word)
  let out = ''
  ls.forEach((l, i) => {
    out += PL[l] ?? l
    // polish reads i before a vowel as a glide, that'd lose a syllable and move
    // the stress. familio has to stay fa-mi-li-o
    if (l === 'i' && VOWELS.has(ls[i + 1] ?? '')) out += 'j'
  })
  return out
}

/** a bit of text, every word respelled, punctuation kept */
export function textToPolish(text: string): string {
  return tokenize(text).map((t) => (t.word ? toPolish(t.raw) : t.raw)).join('')
}

// eo sounds in the ipa symbols a polish voice knows: its sz, ż and ch, and its open e and o
const TO_POLISH_IPA: [RegExp, string][] = [[/ʃ/g, 'ʂ'], [/ʒ/g, 'ʐ'], [/h/g, 'x'], [/e/g, 'ɛ'], [/o/g, 'ɔ']]

/** the word's sounds as ipa for a polish voice (ios), "ĉokolado" -> "t͡ʂɔkɔˈladɔ" */
export function polishIpa(word: string): string {
  return TO_POLISH_IPA.reduce((s, [from, to]) => s.replace(from, to), ipa(word))
}

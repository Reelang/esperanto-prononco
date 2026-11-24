// the computer voice, for words nobody recorded. nothing shipped for it, it's the phone's
// own tts. android: the polish voice reading a polish respelling (lib/polish).
// ios: same voice but handed the exact sounds as IPA (modules/prononco-speech), which
// avoids the slips of the polish spelling. best effort either way, and always shown as a computer voice
import { requireOptionalNativeModule } from 'expo'
import * as Speech from 'expo-speech'
import { Platform } from 'react-native'
import { tokenize } from './phonetics'
import { polishIpa, textToPolish, toPolish } from './polish'

const LANGUAGE = 'pl-PL'
// bit under normal pace, this is for copying not for listenign along
const RATE = 0.85

type IpaSpeech = { speak(parts: { text: string; ipa: string }[], language: string, rate: number): Promise<boolean>; stop(): Promise<void> }
const native = Platform.OS === 'ios' ? requireOptionalNativeModule<IpaSpeech>('PrononcoSpeech') : null

/** true if the phone has the voice we borrow */
export async function hasVoice(): Promise<boolean> {
  try {
    const voices = await Speech.getAvailableVoicesAsync()
    // some android engines list no voices at all until they've spoken once
    return voices.length === 0 || voices.some((v) => v.language.toLowerCase().startsWith('pl'))
  } catch {
    return true
  }
}

/** says the text. true when it finished, false if stopped or it failed */
export function say(text: string): Promise<boolean> {
  if (native) {
    const parts = tokenize(text).map((t) => (t.word && !t.word.foreign ? { text: toPolish(t.raw), ipa: polishIpa(t.raw) } : { text: t.raw, ipa: '' }))
    return native.speak(parts, LANGUAGE, RATE).catch(() => false)
  }
  return new Promise((resolve) => {
    Speech.speak(textToPolish(text), { language: LANGUAGE, rate: RATE, onDone: () => resolve(true), onStopped: () => resolve(false), onError: () => resolve(false) })
  })
}

export function stopSaying() {
  if (native) native.stop().catch(() => {})
  else Speech.stop().catch(() => {})
}

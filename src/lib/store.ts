// what the phone remembers: which items were said, and the settings
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface Saved {
  /** item id -> times completed */
  done: Record<string, number>
  /** play examples at 0.7x */
  slow: boolean
  /** last text in "My text" */
  text: string
}

const KEY = 'prononco/v1'
export const EMPTY: Saved = { done: {}, slow: false, text: 'Saluton! Mi estas Toby, kaj hodiaŭ ni parolos pri Esperanto.' }

export async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Saved>) } : EMPTY
  } catch {
    return EMPTY
  }
}

export const save = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {})

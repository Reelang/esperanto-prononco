// the lesson pack: src/pack/pack.json + clips.json, put together in src/pack/index.ts

export interface Voice {
  /** key into src/pack/audio.ts, or a file uri for a recrding fetched on demand */
  audio: string
  speaker: string
  sec: number
  /** 48 loudness bars, 0-100. empty for fetched recordings */
  peaks: number[]
}

/** a moment in a real video where someone says the word (reelang's reel embed) */
export interface Clip {
  /** the video's slug on reelang.com */
  slug: string
  /** id of the subtitle line that has the word */
  segment: number
  creator: string
  /** that line's text. the app doesnt use it, it's there so clips.json is readable */
  line: string
}

export interface PackWord {
  eo: string
  en: string
  voices: Voice[]
  clip: Clip | null
}

export interface PackSentence extends Voice {
  id: number
  eo: string
  en: string
}

export interface Lesson {
  id: string
  letter: string
  title: string
  note: string
  words: PackWord[]
  sentences: PackSentence[]
}

export interface Pack {
  lessons: Lesson[]
  credits: {
    words: { speaker: string; licence: string; n: number }[]
    sentences: { id: number; speaker: string; licence: string; writer: string; textLicence: string }[]
  }
}

/** one thing to say in a practice round */
export interface Item {
  id: string
  kind: 'word' | 'sentence'
  eo: string
  en: string
  voices: Voice[]
  clip: Clip | null
}

// "My text": paste any esperanto. every word drawn by syllables w/ the stress marked (lib/phonetics).
// words someone recorded can be heard and practised, the rest gets the computer voice (lib/voice).
// "Read it to me" plays the whole thing, people where possible
import * as Clipboard from 'expo-clipboard'
import { Bot, ChevronLeft, ClipboardPaste, Square, User, Volume2, X } from 'lucide-react-native'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Chip, Label, Sounds, Syllables, text } from '../components/ui'
import { play, playbackMode, stopPlayback } from '../lib/audio'
import { onDevCommand } from '../lib/dev'
import { normalize, tokenize, type HintLocale, type WordSounds } from '../lib/phonetics'
import { readingPlan } from '../lib/reading'
import { fetchVoice, isRecorded } from '../lib/recorded'
import type { Item } from '../lib/types'
import { hasVoice, say, stopSaying } from '../lib/voice'
import { FONT, T } from '../theme'

const NO_VOICE = 'Your phone has no Polish voice, which the computer voice borrows. Add Polish in the phone’s text-to-speech settings.'
/** most recorded words a practice round from My text takes */
const MAX_PRACTICE = 30

export function MyText({ value, locale, onChange, onPractise, onBack }: { value: string; locale: HintLocale; onChange: (t: string) => void; onPractise: (items: Item[]) => void; onBack: () => void }) {
  const insets = useSafeAreaInsets()
  const [picked, setPicked] = useState<WordSounds | null>(null)
  const [pickedBy, setPickedBy] = useState<'person' | 'computer'>('person')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  // token indexes being said while reading out loud, null when not reading
  const [saying, setSaying] = useState<number[] | null>(null)
  const [by, setBy] = useState<'person' | 'computer' | null>(null)
  const turn = useRef(0)

  // x-system input (cx, sx...) gets shown w/ the real letters
  const tokens = useMemo(() => tokenize(normalize(value) === value.toLowerCase() ? value : normalize(value)), [value])
  const wordsIn = tokens.filter((t) => t.word).map((t) => t.word!)
  const recorded = [...new Set(wordsIn.map((w) => w.key).filter(isRecorded))]

  const stopReading = () => { turn.current++; setSaying(null); setBy(null); stopPlayback(); stopSaying() }
  useEffect(() => { playbackMode(); return stopReading }, [])
  const person = (w: WordSounds) => !w.foreign && isRecorded(w.key)

  const hear = async (w: WordSounds) => {
    stopReading()
    setPicked(w); setNote(null)
    setBusy(true)
    const audio = person(w) ? (await fetchVoice(w.key))?.audio : null
    setPickedBy(audio ? 'person' : 'computer')
    setBusy(false)
    if (audio) { await play(audio); return }
    // no recording or no connection: computer voice
    if (!(await hasVoice())) { setNote(NO_VOICE); return }
    const mine = turn.current
    if (!(await say(w.text)) && mine === turn.current) setNote('The computer voice could not say this word.')
  }
  const readAloud = async () => {
    if (saying) return stopReading()
    stopPlayback()
    const mine = ++turn.current
    setPicked(null); setNote(null); setSaying([])
    const plan = readingPlan(tokens, isRecorded)
    const spoken = await hasVoice()
    if (!spoken && plan.some((s) => s.kind === 'computer')) setNote(NO_VOICE)
    // fetch one recording ahead so words follow each other w/o a gap
    const fetchOne = async (i: number) => {
      const s = plan[i]
      return s?.kind === 'person' ? ((await fetchVoice(s.key))?.audio ?? null) : null
    }
    let next = fetchOne(0)
    for (let i = 0; i < plan.length && mine === turn.current; i++) {
      const audio = await next
      next = fetchOne(i + 1)
      if (mine !== turn.current) return
      setSaying(plan[i]!.tokens); setBy(audio ? 'person' : 'computer')
      if (audio) { if (!(await play(audio))) break }
      else if (spoken && !(await say(plan[i]!.text)) && mine !== turn.current) break
      if (plan[i]!.pause) await new Promise((r) => setTimeout(r, plan[i]!.pause))
    }
    if (mine === turn.current) { setSaying(null); setBy(null) }
  }
  const practise = async () => {
    setBusy(true); setNote(null)
    const items: Item[] = []
    for (const key of recorded.slice(0, MAX_PRACTICE)) {
      const v = await fetchVoice(key)
      if (v) items.push({ id: `text/${key}`, kind: 'word', eo: key, en: '', voices: [v], clip: null })
    }
    setBusy(false)
    if (items.length) onPractise(items)
    else setNote('Could not fetch the recordings. Check your connection.')
  }
  useEffect(() => onDevCommand((c) => {
    if (c.startsWith('word:')) { const w = wordsIn[Number(c.slice(5))]; if (w) hear(w) }
    else if (c === 'practise') practise()
    else if (c === 'read') readAloud()
  }))

  return (
    <View style={{ flex: 1, backgroundColor: T.ground }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 20, gap: 16 }}>
        <Pressable onPress={onBack} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back" style={{ height: 44, justifyContent: 'center', marginLeft: -6 }}><ChevronLeft size={28} color={T.muted} /></Pressable>
        <Text style={text.h1}>My text</Text>
        <TextInput
          value={value}
          onChangeText={(t) => { stopReading(); onChange(t); setPicked(null) }}
          multiline
          placeholder="Paste or type Esperanto here. cx, gx, sx, ux work too."
          placeholderTextColor={T.muted}
          autoCapitalize="sentences"
          autoCorrect={false}
          spellCheck={false}
          contextMenuHidden={false}
          style={{ minHeight: 96, backgroundColor: T.card, borderWidth: 3, borderColor: T.line, padding: 14, color: T.text, fontFamily: FONT.regular, fontSize: 17, lineHeight: 24, textAlignVertical: 'top' }}
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Chip label="Paste" icon={<ClipboardPaste size={16} color={T.text} />} onPress={async () => { const t = await Clipboard.getStringAsync().catch(() => ''); if (t.trim()) { stopReading(); onChange(t.trim()); setPicked(null) } else setNote('Nothing to paste: copy some Esperanto text first.') }} />
          {value ? <Chip label="Clear" icon={<X size={16} color={T.text} />} onPress={() => { stopReading(); onChange(''); setPicked(null); setNote(null) }} /> : null}
        </View>

        {wordsIn.length ? (
          <>
            <Label>How it sounds · the green syllable carries the stress</Label>
            <Text style={{ lineHeight: 44 }}>
              {tokens.map((t, i) => t.word ? (
                <Text key={i} onPress={() => hear(t.word!)} suppressHighlighting>
                  <Syllables word={t.word} size={27} dots={false} style={(saying ? saying.includes(i) : picked?.key === t.word.key) ? { textDecorationLine: 'underline', textDecorationColor: T.accent } : !person(t.word) ? { color: T.muted } : null} />
                </Text>
              ) : <Text key={i} style={{ fontFamily: FONT.bold, fontSize: 27, color: T.muted }}>{t.raw}</Text>)}
            </Text>
          </>
        ) : null}

        {picked ? (
          <View style={{ backgroundColor: T.card, padding: 16, gap: 10, borderWidth: 3, borderColor: T.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Syllables word={picked} size={34} />
              {busy ? <ActivityIndicator color={T.accent} /> : (
                <Pressable onPress={() => hear(picked)} hitSlop={12} accessibilityRole="button" accessibilityLabel={pickedBy === 'computer' ? 'Hear the computer voice' : 'Hear it'}>{pickedBy === 'computer' ? <Bot size={28} color={T.warn} /> : <Volume2 size={26} color={T.accent} />}</Pressable>
              )}
            </View>
            <Sounds word={picked.key} locale={locale} center={false} />
            {pickedBy === 'computer' ? (
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Bot size={20} color={T.warn} style={{ marginTop: 1 }} />
                <Text style={[text.muted, { fontSize: 14, flex: 1 }]}><Text style={{ color: T.warn, fontFamily: FONT.semi }}>Not a human recording. </Text>{person(picked) ? 'The recording could not be fetched' : 'No one has recorded this form yet'}, so a computer voice makes its best attempt. It can get sounds wrong. Trust the syllables and the stress shown above.</Text>
              </View>
            ) : null}
          </View>
        ) : wordsIn.length ? (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Bot size={20} color={T.warn} style={{ marginTop: 1 }} />
            <Text style={[text.muted, { fontSize: 14, flex: 1 }]}>Tap a word to hear it. Dark words are said by a person. Grey ones have no human recording: a computer voice makes its best attempt and can get sounds wrong.</Text>
          </View>
        ) : null}
        {note ? <Text style={[text.muted, { color: T.warn }]}>{note}</Text> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: T.line, gap: 6 }}>
        {saying && by ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 4 }}>
            {by === 'computer' ? <Bot size={20} color={T.warn} /> : <User size={18} color={T.accent} />}
            <Text style={{ fontFamily: FONT.semi, fontSize: 14, color: by === 'computer' ? T.warn : T.accent }}>{by === 'computer' ? 'Computer voice · not a recording, can be inaccurate' : 'A person'}</Text>
          </View>
        ) : null}
        <Button kind="line" label={saying ? 'Stop' : 'Read it to me'} icon={saying ? <Square size={18} color={T.text} /> : <Volume2 size={20} color={T.text} />} disabled={!wordsIn.length || (busy && !saying)} onPress={readAloud} />
        <Button label={busy ? 'Fetching recordings…' : recorded.length ? `Practise ${Math.min(MAX_PRACTICE, recorded.length)} ${recorded.length === 1 ? 'word' : 'words'} out loud` : 'No recorded words in this text'} disabled={busy || !recorded.length} onPress={practise} />
      </View>
    </View>
  )
}

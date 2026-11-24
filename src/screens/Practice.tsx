// one round of shadowing. one tap runs a whole turn: example plays, mic opens till the
// learner goes quiet, then example and learner play back to back. then again or next
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clapperboard, Mic, Play, RotateCcw, Snail, Square, Users, Volume2, X } from 'lucide-react-native'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ClipSheet } from '../components/ClipSheet'
import { Bars, Button, Chip, Label, Sounds, Syllables, text } from '../components/ui'
import { micAllowed, play, playbackMode, record, stopPlayback, type Take } from '../lib/audio'
import { onDevCommand } from '../lib/dev'
import { tokenize, type HintLocale } from '../lib/phonetics'
import { levelBars, recordLimit, speechBounds, turnIsOver } from '../lib/session'
import type { Item } from '../lib/types'
import { FONT, T } from '../theme'

type Phase = 'ready' | 'model' | 'you' | 'both-model' | 'both-you' | 'review'
const SLOW = 0.7

export function Practice({ title, items, startAt = 0, slow, locale, onSlow, done, onDone, onClose }: {
  title: string
  items: Item[]
  startAt?: number
  slow: boolean
  locale: HintLocale
  onSlow: (slow: boolean) => void
  /** items already said out loud, by id (they get a checkmark) */
  done: Record<string, number>
  /** an item was heard being said, once per round */
  onDone: (item: Item) => void
  onClose: () => void
}) {
  const insets = useSafeAreaInsets()
  const [index, setIndex] = useState(Math.min(startAt, items.length - 1))
  const [phase, setPhase] = useState<Phase>('ready')
  const [voiceAt, setVoiceAt] = useState(0)
  const [take, setTake] = useState<Take | null>(null)
  const [liveBars, setLiveBars] = useState<number[]>([])
  const [modelAt, setModelAt] = useState(0)
  const [youAt, setYouAt] = useState(0)
  const [left, setLeft] = useState(1)
  const [note, setNote] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [clipOpen, setClipOpen] = useState(false)
  const [finished, setFinished] = useState(false)
  const said = useRef(0)
  const credited = useRef(new Set<string>())
  const turn = useRef(0)
  const stopMic = useRef<(() => void) | null>(null)

  const item = items[index]!
  const voice = item.voices[voiceAt % item.voices.length]!
  const rate = slow ? SLOW : 1
  const words = useMemo(() => tokenize(item.eo), [item.eo])
  const focus = item.kind === 'word' ? item.eo : picked

  const halt = useCallback(() => {
    turn.current++
    stopMic.current?.()
    stopMic.current = null
    stopPlayback()
  }, [])

  // new item starts clean
  useEffect(() => {
    halt()
    setPhase('ready'); setTake(null); setLiveBars([]); setModelAt(0); setYouAt(0); setNote(null); setPicked(null); setVoiceAt(0)
  }, [index])
  useEffect(() => { playbackMode(); return halt }, [])

  const listen = async () => {
    halt()
    const id = turn.current
    setPhase('model'); setModelAt(0)
    await play(voice.audio, { rate, onProgress: setModelAt })
    if (id === turn.current) setPhase(take ? 'review' : 'ready')
  }

  const both = async (t: Take, id: number) => {
    setPhase('both-model'); setModelAt(0); setYouAt(0)
    if (!(await play(voice.audio, { rate, onProgress: setModelAt })) || id !== turn.current) return
    setPhase('both-you')
    const b = speechBounds(t.levels)
    await play(t.uri, { from: b ? Math.max(0, b.start - 0.15) : 0, to: b ? Math.min(t.sec, b.end + 0.35) : undefined, onProgress: setYouAt })
    if (id === turn.current) setPhase('review')
  }

  /** example -> mic -> example and learner back to back */
  const runTurn = async () => {
    halt()
    const id = turn.current
    setTake(null); setLiveBars([]); setNote(null); setModelAt(0); setYouAt(0)
    setPhase('model')
    if (!(await play(voice.audio, { rate, onProgress: setModelAt })) || id !== turn.current) return
    if (!(await micAllowed())) { setNote('Esperanto Prononco needs the microphone to let you hear yourself. Allow it in Settings.'); setPhase('ready'); return }
    if (id !== turn.current) return
    setPhase('you'); setLeft(1)
    const limit = recordLimit((voice.sec || 1.5) / rate)
    const r = record(
      (levels, sec) => sec >= limit || turnIsOver(levels, sec),
      (levels, sec) => { setLiveBars(levelBars(levels)); setLeft(Math.max(0, 1 - sec / limit)) },
    )
    stopMic.current = r.stop
    const t = await r.done
    stopMic.current = null
    if (id !== turn.current) return
    if (!t) { setNote('The recording did not work. Try again.'); setPhase('ready'); return }
    setTake(t)
    setLiveBars(levelBars(t.levels))
    credit(t)
    if (!speechBounds(t.levels)) { setNote("I didn't hear you. Tap Again and say it out loud after the example."); setPhase('review'); return }
    await both(t, id)
  }

  /** counts once the learner was actualy heard saying it, once per round */
  const credit = (t: Take) => {
    if (!speechBounds(t.levels) || credited.current.has(item.id)) return
    credited.current.add(item.id); said.current++; onDone(item)
  }
  const next = () => {
    if (index + 1 >= items.length) { halt(); setFinished(true) } else setIndex(index + 1)
  }
  /** jump to any item anytime, whatever is playing or recording stops */
  const go = (to: number) => { if (to >= 0 && to < items.length && to !== index) setIndex(to) }

  const primary = () => {
    if (phase === 'ready') runTurn()
    else if (phase === 'you') stopMic.current?.()
    else if (phase === 'review') next()
    else { halt(); setPhase(take ? 'review' : 'ready') }
  }

  useEffect(() => onDevCommand((c) => {
    if (c === 'primary') primary()
    else if (c === 'listen') listen()
    else if (c === 'again') runTurn()
    else if (c === 'next') next()
    else if (c === 'skip') go(index + 1)
    else if (c === 'back') go(index - 1)
    else if (c === 'slow') onSlow(!slow)
    else if (c === 'voice') setVoiceAt((v) => v + 1)
    else if (c === 'clip') setClipOpen(true)
    else if (c === 'closeclip') setClipOpen(false)
    else if (c.startsWith('pick:')) setPicked(c.slice(5))
    // the simulators mic hears nothing, so stand in the other voice as the learner's take
    else if (c === 'faketake') {
      const v = item.voices[(voiceAt + 1) % item.voices.length]!
      const t: Take = { uri: v.audio, sec: v.sec, levels: (v.peaks.length ? v.peaks : [60]).map((p, i, all) => ({ t: (i / all.length) * v.sec, db: -50 + (p / 100) * 45 })) }
      halt(); setTake(t); setLiveBars(levelBars(t.levels)); setNote(null); credit(t); both(t, turn.current)
    }
  }))

  if (finished) {
    return (
      <View style={{ flex: 1, backgroundColor: T.ground, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20, paddingHorizontal: 24, justifyContent: 'space-between' }}>
        <View />
        <View style={{ alignItems: 'center', gap: 14 }}>
          <View style={{ width: 84, height: 84, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' }}><Check size={44} color={T.onAccent} strokeWidth={3} /></View>
          <Text style={[text.h1, { textAlign: 'center' }]}>Bone farita!</Text>
          <Text style={[text.muted, { textAlign: 'center' }]}>{title}: {said.current} of {items.length} said out loud.</Text>
        </View>
        <Button label="Done" onPress={onClose} />
      </View>
    )
  }

  const busy = phase !== 'ready' && phase !== 'review'
  const primaryLabel = phase === 'ready' ? 'Listen, then say it' : phase === 'model' ? 'Listen…' : phase === 'you' ? 'Your turn. Say it' : phase === 'both-model' ? 'The example…' : phase === 'both-you' ? '…and you' : index + 1 >= items.length ? 'Finish' : 'Next'
  const primaryIcon = phase === 'ready' ? <Play size={22} color={T.onAccent} fill={T.onAccent} /> : phase === 'you' ? <Mic size={22} color={T.onAccent} /> : phase === 'review' ? <ArrowRight size={22} color={T.onAccent} /> : <Volume2 size={22} color={T.accent} />

  return (
    <View style={{ flex: 1, backgroundColor: T.ground, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 14 }}>
      {/* top: close + how far along */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, height: 44 }}>
        <Pressable onPress={() => { halt(); onClose() }} hitSlop={14} accessibilityRole="button" accessibilityLabel="Close"><X size={26} color={T.muted} /></Pressable>
        <View style={{ flex: 1, height: 6, backgroundColor: T.dim, overflow: 'hidden' }}>
          <View style={{ width: `${(index / items.length) * 100}%`, height: 6, backgroundColor: T.fill }} />
        </View>
      </View>
      {/* skip around; a check marks whats been said alredy */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44 }}>
        <Pressable onPress={() => go(index - 1)} disabled={index === 0} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: index === 0 ? 0.25 : 1 }}><ChevronLeft size={26} color={T.text} /></Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 96 }}>
          <Text style={{ fontFamily: FONT.semi, fontSize: 15, color: T.text }}>{index + 1} / {items.length}</Text>
          <View accessibilityLabel={done[item.id] ? 'Said out loud' : 'Not said yet'} style={{ width: 22, height: 22, borderWidth: 2, borderColor: T.line, backgroundColor: done[item.id] ? T.fill : T.ground, alignItems: 'center', justifyContent: 'center' }}>
            {done[item.id] ? <Check size={15} color={T.onAccent} strokeWidth={3.5} /> : null}
          </View>
        </View>
        <Pressable onPress={() => go(index + 1)} disabled={index + 1 >= items.length} hitSlop={10} accessibilityRole="button" accessibilityLabel="Skip to the next one" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: index + 1 >= items.length ? 0.25 : 1 }}><ChevronRight size={26} color={T.text} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12, justifyContent: 'center', gap: 22 }}>
        {/* what to say */}
        <View style={{ alignItems: 'center', gap: 10 }}>
          {item.kind === 'word' ? (
            <Syllables word={item.eo} size={item.eo.length > 10 ? 40 : 54} />
          ) : (
            <Text style={{ textAlign: 'center' }}>
              {words.map((t, i) => t.word ? (
                <Text key={i} onPress={() => setPicked(picked === t.raw ? null : t.raw)} suppressHighlighting>
                  <Syllables word={t.word} size={30} dots={false} style={picked === t.raw ? { textDecorationLine: 'underline', textDecorationColor: T.accent } : null} />
                </Text>
              ) : <Text key={i} style={{ fontFamily: FONT.bold, fontSize: 30, color: T.muted }}>{t.raw}</Text>)}
            </Text>
          )}
          <Text style={[text.muted, { textAlign: 'center', fontSize: 17 }]}>{item.en}</Text>
          {focus ? <Sounds word={focus} locale={locale} /> : <Text style={[text.muted, { fontSize: 13 }]}>Tap a word to see its sounds</Text>}
        </View>

        {/* example and learner, one above the other */}
        <View style={{ gap: 12, backgroundColor: T.card, padding: 16, borderWidth: 3, borderColor: T.line }}>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Label style={phase === 'model' || phase === 'both-model' ? { color: T.accent } : null}>Example · {voice.speaker}</Label>
              <Label>{(voice.sec / rate).toFixed(1)} s</Label>
            </View>
            <Bars bars={voice.peaks} progress={phase === 'model' || phase === 'both-model' ? modelAt : phase === 'ready' ? 0 : 1} />
          </View>
          <View style={{ height: 1, backgroundColor: T.line }} />
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Label style={phase === 'you' ? { color: T.warn } : phase === 'both-you' ? { color: T.text } : null}>{phase === 'you' ? 'You · recording' : 'You'}</Label>
              {take ? <Label>{(() => { const b = speechBounds(take.levels); return b ? (b.end - b.start).toFixed(1) + ' s' : '' })()}</Label> : null}
            </View>
            <Bars bars={liveBars} color={phase === 'you' ? T.warn : T.text} progress={phase === 'you' ? 1 : phase === 'both-you' ? youAt : take ? 1 : 0} />
            {phase === 'you' ? <View style={{ height: 3, backgroundColor: T.dim }}><View style={{ height: 3, width: `${left * 100}%`, backgroundColor: T.warn }} /></View> : null}
          </View>
        </View>

        {note ? <Text style={[text.muted, { textAlign: 'center', color: T.warn }]}>{note}</Text> : null}


        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          <Chip label="Hear it" onPress={listen} icon={<Volume2 size={16} color={T.text} />} />
          <Chip label="Slow" on={slow} onPress={() => onSlow(!slow)} icon={<Snail size={16} color={slow ? T.accent : T.text} />} />
          {item.voices.length > 1 ? <Chip label="Other voice" onPress={() => setVoiceAt((v) => v + 1)} icon={<Users size={16} color={T.text} />} /> : null}
          {item.clip ? <Chip label="In a real video" onPress={() => { halt(); setPhase(take ? 'review' : 'ready'); setClipOpen(true) }} icon={<Clapperboard size={16} color={T.text} />} /> : null}
        </View>
      </ScrollView>

      {/* the big button; after a take "Again" sits next to it */}
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 18 }}>
        {phase === 'review' ? <Button kind="line" label="Again" onPress={runTurn} icon={<RotateCcw size={20} color={T.text} />} style={{ flex: 1 }} /> : null}
        {phase === 'review' && take && speechBounds(take.levels) ? <Button kind="line" label="" onPress={() => { halt(); both(take, turn.current) }} icon={<Volume2 size={20} color={T.text} />} style={{ width: 60, paddingHorizontal: 0 }} /> : null}
        <Button label={primaryLabel} onPress={primary} icon={phase === 'you' ? <Square size={18} color={T.onAccent} fill={T.onAccent} /> : primaryIcon} style={[{ flex: 1.4 }, phase === 'you' ? { backgroundColor: T.warn } : busy ? { backgroundColor: T.dim } : null]} textColor={busy && phase !== 'you' ? T.accent : undefined} />
      </View>

      {item.clip ? <ClipSheet open={clipOpen} clip={item.clip} word={item.eo} onClose={() => setClipOpen(false)} /> : null}
    </View>
  )
}

// a lesson before you practise it: the rule in a few lines, then every word + sentence to tap and hear
import { Check, ChevronLeft, Volume2 } from 'lucide-react-native'
import React, { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Label, Syllables, text } from '../components/ui'
import { play, playbackMode, stopPlayback } from '../lib/audio'
import { lessonItems } from '../lib/session'
import type { Lesson } from '../lib/types'
import { FONT, T } from '../theme'
import { Badge } from './Home'

export function LessonPage({ lesson, done, onStart, onBack }: { lesson: Lesson; done: Record<string, number>; onStart: (at: number) => void; onBack: () => void }) {
  const insets = useSafeAreaInsets()
  const [playing, setPlaying] = useState<string | null>(null)
  const items = lessonItems(lesson)
  useEffect(() => { playbackMode(); return stopPlayback }, [])
  const hear = async (id: string, audio: string) => {
    setPlaying(id)
    await play(audio)
    setPlaying((p) => (p === id ? null : p))
  }
  const firstOpen = Math.max(0, items.findIndex((i) => !done[i.id]))
  return (
    <View style={{ flex: 1, backgroundColor: T.ground }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 20, gap: 18 }}>
        <Pressable onPress={onBack} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back" style={{ height: 44, justifyContent: 'center', marginLeft: -6 }}><ChevronLeft size={28} color={T.muted} /></Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Badge letter={lesson.letter} big />
          <Text style={[text.h1, { flex: 1, fontSize: 28, lineHeight: 32 }]}>{lesson.title}</Text>
        </View>
        <Text style={text.body}>{lesson.note}</Text>

        <Label style={{ marginTop: 6 }}>Words</Label>
        <View style={{ gap: 8 }}>
          {items.filter((i) => i.kind === 'word').map((i) => (
            <Row key={i.id} on={playing === i.id} said={!!done[i.id]} onPress={() => hear(i.id, i.voices[0]!.audio)}>
              <Syllables word={i.eo} size={24} />
              <Text style={[text.muted, { fontSize: 14 }]}>{i.en}</Text>
            </Row>
          ))}
        </View>

        <Label style={{ marginTop: 6 }}>Sentences</Label>
        <View style={{ gap: 8 }}>
          {items.filter((i) => i.kind === 'sentence').map((i) => (
            <Row key={i.id} on={playing === i.id} said={!!done[i.id]} onPress={() => hear(i.id, i.voices[0]!.audio)}>
              <Text style={{ fontFamily: FONT.semi, fontSize: 18, lineHeight: 24, color: T.text }}>{i.eo}</Text>
              <Text style={[text.muted, { fontSize: 14 }]}>{i.en}</Text>
            </Row>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: T.line, backgroundColor: T.ground }}>
        <Button label={firstOpen > 0 ? 'Continue practice' : 'Practise out loud'} onPress={() => onStart(firstOpen)} />
      </View>
    </View>
  )
}

function Row({ children, on, said, onPress }: { children: React.ReactNode; on: boolean; said: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: T.card, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 3, borderColor: on ? T.accent : T.line, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
      <View accessibilityLabel={said ? 'Said out loud' : 'Not said yet'} style={{ width: 22, height: 22, borderWidth: 2, borderColor: T.line, backgroundColor: said ? T.fill : T.ground, alignItems: 'center', justifyContent: 'center' }}>{said ? <Check size={15} color={T.onAccent} strokeWidth={3.5} /> : null}</View>
      <Volume2 size={20} color={on ? T.accent : T.muted} />
    </Pressable>
  )
}

// home: the lessons (one sound each) and the way into "My text"
import { ChevronRight, Info, Type } from 'lucide-react-native'
import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Label, text } from '../components/ui'
import { lessonProgress, nextLesson } from '../lib/session'
import type { Lesson } from '../lib/types'
import { FONT, T } from '../theme'

export function Home({ lessons, done, onLesson, onStart, onText, onAbout }: {
  lessons: Lesson[]
  done: Record<string, number>
  onLesson: (l: Lesson) => void
  onStart: (l: Lesson) => void
  onText: () => void
  onAbout: () => void
}) {
  const insets = useSafeAreaInsets()
  const up = nextLesson(lessons, done)
  const started = Object.keys(done).length > 0
  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.ground }} contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + 28, paddingHorizontal: 20, gap: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={text.h1}><Text style={{ backgroundColor: T.fill }}>Esperanto</Text> Prononco</Text>
          <Text style={[text.body, { color: T.muted }]}>Sound right in Esperanto. Listen to a person, say it, hear yourself next to them.</Text>
        </View>
        <Pressable onPress={onAbout} hitSlop={14} accessibilityRole="button" accessibilityLabel="About" style={{ paddingTop: 8, paddingLeft: 12 }}><Info size={24} color={T.muted} /></Pressable>
      </View>

      {up ? (
        <View style={{ backgroundColor: T.card, padding: 18, gap: 14, borderWidth: 3, borderColor: T.line }}>
          <Label>{started ? 'Next up' : 'Start here'}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Badge letter={up.letter} big />
            <Text style={[text.h2, { flex: 1 }]}>{up.title}</Text>
          </View>
          <Button label={started ? 'Continue' : 'Start'} onPress={() => onStart(up)} />
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Label>The sounds</Label>
        {lessons.map((l) => {
          const p = lessonProgress(l, done)
          return (
            <Pressable key={l.id} onPress={() => onLesson(l)} accessibilityRole="button" accessibilityLabel={l.title}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: T.card, padding: 14, borderWidth: 3, borderColor: T.line, opacity: pressed ? 0.8 : 1 })}>
              <Badge letter={l.letter} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontFamily: FONT.semi, fontSize: 17, color: T.text }}>{l.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1, height: 4, backgroundColor: T.dim }}>
                    <View style={{ width: `${(p.done / p.total) * 100}%`, height: 4, backgroundColor: T.fill }} />
                  </View>
                  <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: T.muted }}>{p.done}/{p.total}</Text>
                </View>
              </View>
              <ChevronRight size={20} color={T.muted} />
            </Pressable>
          )
        })}
      </View>

      <Pressable onPress={onText} accessibilityRole="button" accessibilityLabel="My text"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: 3, borderColor: T.line, backgroundColor: T.dim, opacity: pressed ? 0.8 : 1 })}>
        <Type size={26} color={T.text} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: FONT.bold, fontSize: 17, color: T.text }}>My text</Text>
          <Text style={[text.muted, { fontSize: 14 }]}>Paste what you want to say. See every word's syllables and stress, and practise it.</Text>
        </View>
        <ChevronRight size={20} color={T.text} />
      </Pressable>
    </ScrollView>
  )
}

export function Badge({ letter, big = false }: { letter: string; big?: boolean }) {
  const size = big ? 60 : 48
  // one letter fills the badge, longer ones ("aeiou", "–◆–") shrink to stay on one line
  const fontSize = letter.length <= 1 ? size * 0.5 : letter.length <= 3 ? size * 0.36 : size * 0.25
  return (
    <View style={{ width: size, height: size, backgroundColor: T.fill, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: FONT.bold, fontSize, color: T.onAccent, textAlign: 'center' }} numberOfLines={1}>{letter}</Text>
    </View>
  )
}

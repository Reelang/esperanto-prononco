import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold, useFonts } from '@expo-google-fonts/space-grotesk'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getLocales } from 'expo-localization'
import { StatusBar } from 'expo-status-bar'
import React, { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { emitDevCommand } from './lib/dev'
import { hintLocale } from './lib/phonetics'
import { lessonItems } from './lib/session'
import { EMPTY, load, save, type Saved } from './lib/store'
import type { Item, Lesson } from './lib/types'
import { pack } from './pack'
import { About } from './screens/About'
import { Home } from './screens/Home'
import { LessonPage } from './screens/LessonPage'
import { MyText } from './screens/MyText'
import { Practice } from './screens/Practice'
import { T } from './theme'

// no nav library, five screens and a back target is all it needs
type Screen =
  | { at: 'home' }
  | { at: 'lesson'; lesson: Lesson }
  | { at: 'practice'; title: string; items: Item[]; startAt: number; back: Screen }
  | { at: 'text' }
  | { at: 'about' }

export default function App() {
  const [fonts] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold })
  const [saved, setSaved] = useState<Saved | null>(null)
  const [screen, setScreen] = useState<Screen>({ at: 'home' })
  const savedRef = useRef<Saved>(EMPTY)
  const locale = hintLocale(getLocales()[0]?.languageCode)

  useEffect(() => { load().then((s) => { savedRef.current = s; setSaved(s) }) }, [])
  const update = (patch: Partial<Saved>) => {
    const s = { ...savedRef.current, ...patch }
    savedRef.current = s
    setSaved(s)
    save(s)
  }

  const practise = (lesson: Lesson, startAt: number, back: Screen) => setScreen({ at: 'practice', title: lesson.title, items: lessonItems(lesson), startAt, back })
  const firstOpen = (lesson: Lesson) => Math.max(0, lessonItems(lesson).findIndex((i) => !savedRef.current.done[i.id]))

  // dev builds only: scripts/dev-server.mjs drives the app from the terminal (cmds in lib/dev.ts)
  useEffect(() => {
    const dev = process.env.EXPO_PUBLIC_PRONONCO_DEV
    if (!__DEV__ || !dev) return
    let seen = -1
    const id = setInterval(async () => {
      try {
        const c = (await (await fetch(`${dev}/dev/command`)).json()) as { n: number; to: string }
        if (seen === -1) { seen = c.n; return }
        if (c.n === seen) return
        seen = c.n
        const [verb, a, b] = c.to.split(':')
        const lesson = pack.lessons.find((l) => l.id === a)
        if (verb === 'reset') { await AsyncStorage.clear(); savedRef.current = EMPTY; setSaved(EMPTY); setScreen({ at: 'home' }) }
        // settext:<url-encoded text> fills My text.
        else if (verb === 'settext') { update({ text: decodeURIComponent(c.to.slice(8)) }); setScreen({ at: 'text' }) }
        else if (verb === 'home' || verb === 'text' || verb === 'about') setScreen({ at: verb })
        else if (verb === 'lesson' && lesson) setScreen({ at: 'lesson', lesson })
        else if (verb === 'practice' && lesson) practise(lesson, Number(b || 0), { at: 'home' })
        else emitDevCommand(c.to)
      } catch {}
    }, 700)
    return () => clearInterval(id)
  }, [])

  if (!fonts || !saved) return <View style={{ flex: 1, backgroundColor: T.ground }} />

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen.at === 'home' ? (
        <Home lessons={pack.lessons} done={saved.done} onLesson={(lesson) => setScreen({ at: 'lesson', lesson })} onStart={(l) => practise(l, firstOpen(l), { at: 'home' })} onText={() => setScreen({ at: 'text' })} onAbout={() => setScreen({ at: 'about' })} />
      ) : screen.at === 'lesson' ? (
        <LessonPage lesson={screen.lesson} done={saved.done} onStart={(at) => practise(screen.lesson, at, screen)} onBack={() => setScreen({ at: 'home' })} />
      ) : screen.at === 'practice' ? (
        <Practice
          key={screen.title + screen.startAt}
          title={screen.title}
          items={screen.items}
          startAt={screen.startAt}
          slow={saved.slow}
          locale={locale}
          onSlow={(slow) => update({ slow })}
          done={saved.done}
          onDone={(item) => update({ done: { ...savedRef.current.done, [item.id]: (savedRef.current.done[item.id] ?? 0) + 1 } })}
          onClose={() => setScreen(screen.back)}
        />
      ) : screen.at === 'text' ? (
        <MyText value={saved.text} locale={locale} onChange={(text) => update({ text })} onPractise={(items) => setScreen({ at: 'practice', title: 'My text', items, startAt: 0, back: { at: 'text' } })} onBack={() => setScreen({ at: 'home' })} />
      ) : (
        <About pack={pack} onBack={() => setScreen({ at: 'home' })} />
      )}
    </SafeAreaProvider>
  )
}

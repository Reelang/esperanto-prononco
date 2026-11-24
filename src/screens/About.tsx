// about: what the app is, whose voices are in it, where the videos come from.
// feedback/privacy/support/terms come from the env (src/config.ts), a row only shows when its set
import { ChevronLeft, ExternalLink, Mail } from 'lucide-react-native'
import React from 'react'
import { Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HUB_URL } from '../components/ClipSheet'
import { Label, text } from '../components/ui'
import { config } from '../config'
import type { Pack } from '../lib/types'
import { FONT, T } from '../theme'

export function About({ pack, onBack }: { pack: Pack; onBack: () => void }) {
  const insets = useSafeAreaInsets()
  const sentenceVoices = [...new Set(pack.credits.sentences.map((s) => s.speaker))]
  const writers = [...new Set(pack.credits.sentences.map((s) => s.writer).filter(Boolean))]
  const { feedbackEmail, privacyUrl, supportUrl, termsUrl } = config
  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.ground }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, paddingHorizontal: 20, gap: 16 }}>
      <Pressable onPress={onBack} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back" style={{ height: 44, justifyContent: 'center', marginLeft: -6 }}><ChevronLeft size={28} color={T.muted} /></Pressable>
      <Text style={text.h1}>About</Text>
      <Text style={text.body}>Esperanto is read exactly as it is written, and every word is stressed on its second-to-last syllable. So this app works out the sounds of any word by rule. The voices in the lessons are people.</Text>
      <Text style={text.body}>Your recordings stay on your phone. The app has no account and collects nothing.</Text>

      <Label style={{ marginTop: 8 }}>Voices · words</Label>
      <Text style={text.muted}>From Lingua Libre on Wikimedia Commons, trimmed and levelled:</Text>
      {pack.credits.words.map((c) => <Text key={c.speaker} style={text.body}>{c.speaker} <Text style={{ color: T.muted }}>· {c.licence}</Text></Text>)}

      <Label style={{ marginTop: 8 }}>Voices · sentences</Label>
      <Text style={text.body}>{sentenceVoices.join(', ')} <Text style={{ color: T.muted }}>· CC BY 4.0, from Tatoeba</Text></Text>
      <Text style={text.muted}>Sentences written by Tatoeba contributors ({writers.join(', ')}), CC BY 2.0 FR.</Text>

      <Label style={{ marginTop: 8 }}>Computer voice</Label>
      <Text style={text.body}>In “My text”, a word nobody has recorded is said by your phone's own Polish voice, which has the same sounds and the same stress. It is not a human recording and it can get sounds wrong. It is always marked with a robot.</Text>

      <Label style={{ marginTop: 8 }}>The videos</Label>
      <Text style={text.body}>“In a real video” plays a moment from an Esperanto creator's video through Reelang, where you can watch Esperanto with tappable subtitles.</Text>
      <LinkRow label="Esperanto videos on Reelang" url={HUB_URL} />
      {privacyUrl ? <LinkRow label="Privacy policy" url={privacyUrl} /> : null}
      {termsUrl ? <LinkRow label="Terms" url={termsUrl} /> : null}
      {supportUrl ? <LinkRow label="Help" url={supportUrl} /> : null}

      {feedbackEmail ? (
        <>
          <Label style={{ marginTop: 8 }}>Feedback</Label>
          <Text style={text.body}>Something sounds wrong, or you miss something? Write to me.</Text>
          <Pressable onPress={() => Linking.openURL(`mailto:${feedbackEmail}?subject=${encodeURIComponent('Esperanto Prononco')}`).catch(() => {})} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mail size={16} color={T.accent} />
            <Text style={{ fontFamily: FONT.semi, fontSize: 16, color: T.accent }}>{feedbackEmail}</Text>
          </Pressable>
        </>
      ) : null}
    </ScrollView>
  )
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url).catch(() => {})} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={{ fontFamily: FONT.semi, fontSize: 16, color: T.accent }}>{label}</Text>
      <ExternalLink size={16} color={T.accent} />
    </Pressable>
  )
}

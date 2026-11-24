// a lesson word said by a real person in a real video. it's reelang's reel embed, opened on
// the subtitle line that has the word, with the word highlighted. the videos themselves stay on
// their platforms (youtube etc), the embed jsut plays them.
// source=prononco tells reelang.com not to load any analytics in here, the app collects nothing
import { ArrowLeft, ExternalLink } from 'lucide-react-native'
import React from 'react'
import { Linking, Modal, Platform, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import type { Clip } from '../lib/types'
import { FONT, T } from '../theme'
import { Button, Label } from './ui'

const SITE = 'https://reelang.com'
export const HUB_URL = `${SITE}/learn/esperanto?utm_source=prononco&utm_medium=app`

export function clipUrl(clip: Clip, word: string): string {
  const q = new URLSearchParams({ from: String(clip.segment), to: String(clip.segment), mark: word, lang: 'en', source: 'prononco' })
  return `${SITE}/embed/reel/${clip.slug}?${q}`
}

export function ClipSheet({ open, clip, word, onClose }: { open: boolean; clip: Clip; word: string; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: T.ground, paddingBottom: insets.bottom + 12 }}>
        {/* ios shows it as a sheet under the status bar, android goes fullscreen */}
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 18, paddingTop: 18 + (Platform.OS === 'android' ? insets.top : 0), gap: 14 }}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back to practice" style={{ width: 48, height: 48, borderWidth: 3, borderColor: T.line, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={24} color={T.text} /></Pressable>
          <View style={{ flex: 1, gap: 3 }}>
            <Label>In a real video</Label>
            <Text style={{ fontFamily: FONT.bold, fontSize: 20, color: T.text }} numberOfLines={1}>
              “{word}” · {clip.creator}
            </Text>
          </View>
        </View>
        {open ? (
          <WebView
            source={{ uri: clipUrl(clip, word) }}
            style={{ flex: 1, backgroundColor: T.ground }}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            allowsFullscreenVideo
            javaScriptEnabled
            domStorageEnabled
            // links in the card (creator, "watch on reelang") go to the browser, not in the sheet
            onShouldStartLoadWithRequest={(req) => {
              if (req.navigationType === 'click' && req.isTopFrame !== false) { Linking.openURL(req.url).catch(() => {}); return false }
              return true
            }}
          />
        ) : null}
        <Pressable onPress={() => Linking.openURL(HUB_URL).catch(() => {})} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 }}>
          <Text style={{ fontFamily: FONT.semi, fontSize: 15, color: T.accent }}>More Esperanto videos on Reelang</Text>
          <ExternalLink size={16} color={T.accent} />
        </Pressable>
        <View style={{ paddingHorizontal: 18 }}>
          <Button label="Back to practice" icon={<ArrowLeft size={22} color={T.onAccent} />} onPress={onClose} />
        </View>
      </View>
    </Modal>
  )
}

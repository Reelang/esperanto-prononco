// the small shared bits: a word drawn by syllables, loudness bars, buttons, chips
import React from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { analyze, respell, type HintLocale, type WordSounds } from '../lib/phonetics'
import { FONT, T } from '../theme'

/** a word as its syllables, stressed one on green: sa·LU·ton.
 *  `dots` off for running text, there a dot b/w syllables reads like a space */
export function Syllables({ word, size = 44, dim = false, dots = true, style }: { word: string | WordSounds; size?: number; dim?: boolean; dots?: boolean; style?: StyleProp<TextStyle> }) {
  const w = typeof word === 'string' ? analyze(word) : word
  return (
    <Text style={[{ fontFamily: FONT.bold, fontSize: size, lineHeight: size * 1.18, color: dim ? T.muted : T.text, letterSpacing: -0.5 }, style]} accessibilityLabel={w.text}>
      {w.shown.map((s, i) => (
        <Text key={i}>
          {dots && i > 0 ? <Text style={{ color: T.muted, opacity: 0.45 }}>·</Text> : null}
          <Text style={i === w.stress ? { backgroundColor: T.fill } : null}>{s}</Text>
        </Text>
      ))}
    </Text>
  )
}

/** ipa + the respelling for the readers language, under a word */
export function Sounds({ word, locale, center = true }: { word: string; locale: HintLocale; center?: boolean }) {
  const w = analyze(word)
  return (
    <View style={{ alignItems: center ? 'center' : 'flex-start', gap: 2 }}>
      {/* no fontFamily on purpose, the system font has every ipa char */}
      <Text style={{ color: T.muted, fontSize: 17 }}>/{w.ipa}/</Text>
      <Text style={{ color: T.muted, fontSize: 15, fontFamily: FONT.medium }}>{respell(word, locale)}</Text>
    </View>
  )
}

/** loudness bars. `progress` (0-1) lights up what's been played, empty `bars` = flat row */
export function Bars({ bars, progress = 0, color = T.accent, height = 44, count = 48 }: { bars: number[]; progress?: number; color?: string; height?: number; count?: number }) {
  const data = bars.length ? bars : new Array<number>(count).fill(6)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height, gap: 2 }}>
      {data.map((v, i) => (
        <View key={i} style={{ flex: 1, height: Math.max(3, (Math.max(v, 4) / 100) * height), backgroundColor: color, opacity: bars.length === 0 ? 0.18 : (i + 0.5) / data.length <= progress ? 1 : 0.38 }} />
      ))}
    </View>
  )
}

export function Button({ label, onPress, kind = 'solid', icon, style, disabled, textColor }: { label: string; onPress: () => void; kind?: 'solid' | 'line' | 'ghost'; icon?: React.ReactNode; style?: StyleProp<ViewStyle>; disabled?: boolean; textColor?: string }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.button, kind === 'solid' ? s.solid : kind === 'line' ? s.lineBtn : s.ghost, { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}>
      {icon}
      {label ? <Text style={[s.buttonText, { color: textColor ?? (kind === 'solid' ? T.onAccent : T.text) }]}>{label}</Text> : null}
    </Pressable>
  )
}

export function Chip({ label, onPress, on = false, icon }: { label: string; onPress: () => void; on?: boolean; icon?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}
      style={({ pressed }) => [s.chip, on ? { backgroundColor: T.dim, borderColor: T.accent } : null, { opacity: pressed ? 0.75 : 1 }]}>
      {icon}
      <Text style={[s.chipText, on ? { color: T.accent } : null]}>{label}</Text>
    </Pressable>
  )
}

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.label, style]}>{children}</Text>
}

export const text = StyleSheet.create({
  h1: { fontFamily: FONT.bold, fontSize: 34, lineHeight: 38, color: T.text, letterSpacing: -0.8 },
  h2: { fontFamily: FONT.bold, fontSize: 22, lineHeight: 27, color: T.text, letterSpacing: -0.3 },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 24, color: T.text },
  muted: { fontFamily: FONT.regular, fontSize: 15, lineHeight: 21, color: T.muted },
})

const s = StyleSheet.create({
  button: { minHeight: 56, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: T.fill, borderWidth: 3, borderColor: T.line },
  lineBtn: { borderWidth: 3, borderColor: T.line, backgroundColor: T.card },
  ghost: {},
  buttonText: { fontFamily: FONT.bold, fontSize: 17 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, minHeight: 40, borderWidth: 3, borderColor: T.line, backgroundColor: T.card },
  chipText: { fontFamily: FONT.semi, fontSize: 14, color: T.text },
  label: { fontFamily: FONT.semi, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: T.muted },
})

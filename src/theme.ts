// colours are in theme.json bc app.config.js needs them too (splash, window bg).
// white, ink, and the esperanto green as the only accent
import theme from './theme.json'

export type Theme = { ground: string; card: string; line: string; text: string; muted: string; accent: string; fill: string; onAccent: string; dim: string; warn: string }
export const T: Theme = theme
export const FONT = { regular: 'SpaceGrotesk_400Regular', medium: 'SpaceGrotesk_500Medium', semi: 'SpaceGrotesk_600SemiBold', bold: 'SpaceGrotesk_700Bold' }

// contact + legal links, from the env so theyre not baked into the code.
// expo inlines EXPO_PUBLIC_* at build time (.env, see .env.example). unset = the about screen just leaves that row out
export const config = {
  feedbackEmail: process.env.EXPO_PUBLIC_FEEDBACK_EMAIL || '',
  privacyUrl: process.env.EXPO_PUBLIC_PRIVACY_URL || '',
  supportUrl: process.env.EXPO_PUBLIC_SUPPORT_URL || '',
  termsUrl: process.env.EXPO_PUBLIC_TERMS_URL || '',
}

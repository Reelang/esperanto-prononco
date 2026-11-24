// colours shared w/ the app (src/theme.json). `fill` is the esperanto green for surfaces w/ ink
// text on them, `accent` its darker cousin for green text + icons on white (the bright one is 1.8:1 there)
const theme = require("./src/theme.json");

module.exports = {
  expo: {
    name: "Esperanto Prononco",
    slug: "prononco",
    scheme: "prononco",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    icon: "./assets/icon.png",
    backgroundColor: theme.ground,
    splash: { backgroundColor: theme.ground, image: "./assets/splash.png", resizeMode: "contain" },
    ios: {
      bundleIdentifier: "com.reelang.prononco",
      supportsTablet: false,
      infoPlist: { ITSAppUsesNonExemptEncryption: false },
    },
    android: {
      package: "com.reelang.prononco",
      // expo-audio and RN declare these for stuff the app doesnt use
      // (lock screen playback, debug overlay, old style storage)
      blockedPermissions: ["android.permission.FOREGROUND_SERVICE", "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK", "android.permission.SYSTEM_ALERT_WINDOW", "android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE"],
      adaptiveIcon: { foregroundImage: "./assets/icon-foreground.png", backgroundColor: theme.ground },
    },
    plugins: [
      ["expo-audio", { microphonePermission: "Esperanto Prononco records you saying a word or sentence so you can hear yourself next to the example. Recordings stay on your phone." }],
      "expo-asset",
      "expo-font",
      "expo-localization",
    ],
  },
};

module.exports = {
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#364D37"
    },
    package: "com.quietversemobile.app",
    versionCode: 17
  },
  assetBundlePatterns: ["**/*"],
  experiments: { typedRoutes: true, tsconfigPaths: true },
  icon: "./assets/images/icon.png",
  ios: { supportsTablet: true, bundleIdentifier: "com.quietversemobile.app", buildNumber: "17" },
  name: "Logia Zonta",
  orientation: "portrait",
  plugins: [
  "expo-font",
  "expo-asset",
  "expo-video",
  "expo-web-browser",
  "expo-image",
  [
  "expo-splash-screen",
  {
    image: "./assets/images/splash.png",
    resizeMode: "contain",
    backgroundColor: "#364D37",
    imageWidth: 200
  }],


  "expo-status-bar",

  [
  "expo-router",
  {


  }]],





  scheme: "logia-zonta",
  slug: "firman-hidup-kekal",
  userInterfaceStyle: "automatic",
  version: "1.0.17",
  web: { bundler: "metro", output: "single", favicon: "./assets/images/favicon.png" },
  platforms: ["ios", "android", "web"],
  description:
  "Bible Study. The Words of Eternal Life, Inspired,  inerrant, infallible, absolute truth.\nAlkitab Indonesia, Kitab Suci Literal translated from Masoretic Text and Textus Receptus."
};

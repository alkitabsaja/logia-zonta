const appName = "Firman Hidup Kekal";

module.exports = {
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#364D37"
    },
    package: "com.dennyhalim.kitabsuciliteral",
    intentFilters: [
    {
      action: "VIEW",
      autoVerify: true,
      data: [{ scheme: "https", host: "kitabsuci.alkitabiah.org", pathPrefix: "/" }],
      category: ["BROWSABLE", "DEFAULT"]
    }],


    versionCode: 10
  },
  assetBundlePatterns: ["**/*"],
  experiments: { typedRoutes: true, tsconfigPaths: true },
  icon: "./assets/firmanhidupkekal.jpg",
  ios: { supportsTablet: true, bundleIdentifier: "com.quietversemobile.app", buildNumber: "10" },
  name: appName,
  extra: { appName },
  orientation: "portrait",
  plugins: [
  [
  "expo-build-properties",
  {
    android: {
      enableMinifyInReleaseBuilds: true,
      enableShrinkResourcesInReleaseBuilds: true
    }
  }],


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
  version: "1.0.10",
  web: { bundler: "metro", output: "static", favicon: "./assets/images/favicon.png" },
  platforms: ["ios", "android", "web"],
  description:
  "Bible Study. The Words of Eternal Life, Inspired,  inerrant, infallible, absolute truth.\nAlkitab Indonesia, Kitab Suci Literal translated from Masoretic Text and Textus Receptus.",
  splash: { image: "./assets/images/adaptive-icon.png", resizeMode: "native" }
};

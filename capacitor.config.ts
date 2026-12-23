import type { CapacitorConfig } from "@capacitor/cli";
import { androidAds } from "./scripts/androidAds";

const ads = androidAds(process.env);
const config: CapacitorConfig = {
  appId: "com.worldofconflict.game",
  appName: "World Of Conflict",
  webDir: "dist-mobile",
  backgroundColor: "#0B1020",
  includePlugins: [
    "@capacitor/app",
    "@capacitor/haptics",
    ...(ads ? ["@capacitor-community/admob"] : []),
  ],
  plugins: {
    SystemBars: { hidden: true },
    // Gradle reads this synced value for the manifest placeholder.
    ...(ads ? { AdMob: { appId: ads.appId } } : {}),
  },
};
export default config;

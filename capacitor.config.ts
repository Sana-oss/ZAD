import type {CapacitorConfig} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sanaoss.zad',
  appName: 'ZAD',
  webDir: 'dist',
  server: {
    // Serve the bundled assets over https on Android to keep cookies/storage stable.
    androidScheme: 'https',
  },
  plugins: {
    // res/drawable/ic_stat_zad.xml, from scripts/generate-icons.mjs.
    LocalNotifications: { smallIcon: 'ic_stat_zad', iconColor: '#3A5A40' },
  },
};

export default config;

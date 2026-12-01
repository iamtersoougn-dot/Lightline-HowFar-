import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.theaffilmtiser.lightline',
  appName: 'Lightline',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Allows http:// to a dev backend on your LAN. Remove for production builds.
    cleartext: true
  },
  plugins: {
    // Daily Guide in the background (Android WorkManager): about once an hour, even when the
    // app is closed. Android may run it later to save battery. See src/background/.
    BackgroundRunner: {
      label: 'com.theaffilmtiser.lightline.guide',
      src: 'runners/guide-runner.js',
      event: 'guideTick',
      repeat: true,
      interval: 60,
      autoStart: true
    },
    LocalNotifications: {
      // Add res/drawable/ic_stat_bolt.png and a custom sound in the android project, then
      // set smallIcon / sound here. Leaving them unset uses the system defaults.
      iconColor: '#10B981'
    }
  }
};

export default config;

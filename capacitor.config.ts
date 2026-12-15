import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.setly.android',
  appName: 'Setly',
  webDir: 'dist',
  android: {
    backgroundColor: '#0d0e11',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_setly',
      iconColor: '#c6f432',
    },
  },
}

export default config

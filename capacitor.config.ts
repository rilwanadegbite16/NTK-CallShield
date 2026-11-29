import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ntk.callshield',
  appName: 'NTK CallShield',
  webDir: 'dist',
  backgroundColor: '#101113',
  android: {
    allowMixedContent: false,
    backgroundColor: '#101113',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // ...your existing config...

  ios: {
    handleApplicationNotifications: false,
    cordovaSwiftPackageManagerEnabled: false,
  },
};

export default config;

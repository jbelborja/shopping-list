import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Shopping List',
  slug: 'shopping-list',
  version: "1.0.5",
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'shoppinglist',
  userInterfaceStyle: 'dark',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#020617',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.jbelborja.shoppinglist',
    googleServicesFile: './GoogleService-Info.plist',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#020617',
    },
    package: 'com.jbelborja.shoppinglist',
    versionCode: 6,
    permissions: ['android.permission.REQUEST_INSTALL_PACKAGES'],
    googleServicesFile: './google-services.json',
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
  },
  experiments: {
    baseUrl: '/shopping-list',
  },
  plugins: [
    'expo-router',
    '@react-native-google-signin/google-signin',
    [
      'expo-notifications',
      {
        icon: './assets/icon.png',
        color: '#6366F1',
      },
    ],
    [
      '@jbelborja/expo-kit/plugin',
      {
        fixKotlin: true,
        kotlinVersion: '1.9.25',
        patchPodfile: true,
        iosDeploymentTarget: '15.1',
        firebaseNativePods: false,
        swiftVersion: '5.0',
      },
    ],
  ],
});

// app/_layout.tsx

// -----------------------------------------------------------
// Reanimated config (must run BEFORE importing 'react-native-reanimated')
// Put this at the very top of your app entry file.
// Ideally move these types into a `global.d.ts` file instead.
// -----------------------------------------------------------

interface ReanimatedConfig {
  disableRenderPassAnimations?: boolean;
  strict?: boolean;
}

declare global {
  var _reanimated_config: ReanimatedConfig | undefined;
}

// Only set in dev to avoid changing production behaviour
if (__DEV__) {
  global._reanimated_config = {
    disableRenderPassAnimations: false,
    strict: false, // ❗ prefer to fix causes instead of silencing warnings
  };
}

// now import reanimated so it can read global._reanimated_config
// import 'react-native-reanimated';
import { Stack } from 'expo-router';
import React from 'react';
import './global.css';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  // const isAuthenticated = false; // replace with real auth
  return (
    <SafeAreaProvider>
      <Stack>
        <Stack.Screen name="(screens)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/Signup" options={{ headerShown: false }} />
        <Stack.Screen name="(screens)/chat/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}

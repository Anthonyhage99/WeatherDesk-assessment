import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import {
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";

import { BloomPalette } from "@/constants/theme";
import { BloomThemeProvider, useTheme } from "@/context/ThemeContext";

export const unstable_settings = {
  anchor: "(tabs)",
};

function RootNavigator() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen
        name="modal"
        options={{ presentation: "modal", title: "Modal" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <BloomThemeProvider>
      <NavigationShell />
    </BloomThemeProvider>
  );
}

function NavigationShell() {
  const { darkMode } = useTheme();
  const colors = BloomPalette[darkMode ? "dark" : "light"];
  const navTheme = {
    ...DefaultTheme,
    dark: darkMode,
    colors: {
      ...DefaultTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <RootNavigator />
      <StatusBar style={darkMode ? "light" : "dark"} />
    </ThemeProvider>
  );
}

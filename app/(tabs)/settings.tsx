import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  BloomButton,
  BloomCard,
  BloomScreen,
  BloomText,
  useBloomColors,
} from "@/components/bloom-ui";
import { useTheme } from "@/context/ThemeContext";

const PROFILE_NAME_KEY = "bloom_profile_name";

export default function SettingsScreen() {
  const colors = useBloomColors();
  const { darkMode, toggleDarkMode } = useTheme();

  const [profileName, setProfileName] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const savedName = await AsyncStorage.getItem(PROFILE_NAME_KEY);
        if (savedName) setProfileName(savedName);
      } catch (e) {
        console.log("Error loading profile name", e);
      }
    })();
  }, []);

  async function saveProfileName() {
    await AsyncStorage.setItem(PROFILE_NAME_KEY, profileName.trim() || "friend");
    setStatus("Profile name saved.");
  }

  return (
    <BloomScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <BloomText variant="hero">Settings</BloomText>
        <BloomText muted style={styles.subtitle}>
          Personalize WeatherDesk and choose how the app looks.
        </BloomText>

        <BloomCard style={styles.sectionCard}>
          <BloomText variant="section">Profile</BloomText>
          <BloomText variant="label" style={styles.inputLabel}>
            Profile name
          </BloomText>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceMuted,
                color: colors.text,
              },
            ]}
            placeholder="Your name or nickname"
            placeholderTextColor={colors.muted}
            value={profileName}
            onChangeText={setProfileName}
          />
          <BloomButton
            variant="secondary"
            style={styles.saveNameButton}
            onPress={saveProfileName}
          >
            Save name
          </BloomButton>
          <SettingRow
            title="Dark mode"
            subtitle="Use a calmer low-light theme."
            value={darkMode}
            onValueChange={toggleDarkMode}
          />
        </BloomCard>

        <BloomCard style={styles.sectionCard}>
          <BloomText variant="section">About WeatherDesk</BloomText>
          <BloomText muted style={styles.sectionCopy}>
            WeatherDesk is a small weather app that uses live Open-Meteo data
            for location search, current weather, a five-day forecast, saved
            requests, and simple exports.
          </BloomText>
          <BloomText muted variant="small" style={styles.versionText}>
            WeatherDesk v1.0
          </BloomText>
        </BloomCard>

        {status ? (
          <BloomCard muted style={styles.statusCard}>
            <BloomText>{status}</BloomText>
          </BloomCard>
        ) : null}
      </ScrollView>
    </BloomScreen>
  );
}

function SettingRow({
  title,
  subtitle,
  value,
  onValueChange,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  const colors = useBloomColors();

  return (
    <View style={[styles.settingRow, { borderColor: colors.border }]}>
      <View style={styles.settingText}>
        <BloomText variant="label">{title}</BloomText>
        <BloomText muted variant="small">
          {subtitle}
        </BloomText>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primarySoft }}
        thumbColor={value ? colors.primary : colors.muted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 90,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 16,
  },
  sectionCard: {
    marginBottom: 14,
  },
  sectionCopy: {
    marginTop: 6,
  },
  inputLabel: {
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  saveNameButton: {
    marginTop: 10,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 14,
    marginTop: 14,
  },
  settingText: {
    flex: 1,
    paddingRight: 14,
  },
  dangerStack: {
    gap: 10,
    marginTop: 14,
  },
  logoutButton: {
    marginTop: 4,
  },
  versionText: {
    marginTop: 10,
  },
  statusCard: {
    marginTop: 14,
  },
});

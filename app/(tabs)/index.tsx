import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  BloomButton,
  BloomCard,
  BloomChip,
  BloomScreen,
  BloomText,
  useBloomColors,
} from "@/components/bloom-ui";

const WEATHER_RECORDS_KEY = "weather_records_v1";
const OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

type WeatherDay = {
  date: string;
  max: number;
  min: number;
  code: number;
  wind: number;
  rain: number;
};

type WeatherRecord = {
  id: string;
  locationName: string;
  latitude: number;
  longitude: number;
  startDate: string;
  endDate: string;
  createdAt: string;
  notes: string;
  days: WeatherDay[];
};

type ForecastResponse = {
  current_weather?: {
    temperature: number;
    windspeed: number;
    weathercode: number;
    time: string;
  };
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weathercode: number[];
    windspeed_10m_max: number[];
    precipitation_probability_max: number[];
  };
};

type GeocodeResult = {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
};

const todayKey = new Date().toISOString().slice(0, 10);
const fiveDaysFromNow = getDateOffset(4);

export default function HomeScreen() {
  const colors = useBloomColors();
  const [location, setLocation] = useState("Boca Raton");
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState(fiveDaysFromNow);
  const [forecast, setForecast] = useState<WeatherRecord | null>(null);
  const [records, setRecords] = useState<WeatherRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState("");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(WEATHER_RECORDS_KEY)
      .then((raw) => {
        if (active && raw) setRecords(JSON.parse(raw));
      })
      .catch(() => setMessage("Saved weather history could not be loaded."));
    return () => {
      active = false;
    };
  }, []);

  async function saveRecords(next: WeatherRecord[]) {
    setRecords(next);
    await AsyncStorage.setItem(WEATHER_RECORDS_KEY, JSON.stringify(next));
  }

  async function searchWeather() {
    const cleanLocation = location.trim();
    const validation = validateSearch(cleanLocation, startDate, endDate);
    if (validation) {
      setMessage(validation);
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const place = await geocodeLocation(cleanLocation);
      const nextForecast = await fetchWeatherRecord(place, startDate, endDate);
      setForecast(nextForecast);
    } catch (error) {
      setForecast(null);
      setMessage(error instanceof Error ? error.message : "Weather request failed.");
    } finally {
      setLoading(false);
    }
  }

  async function useCurrentLocation() {
    setMessage("");
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (!nav?.geolocation) {
      setMessage("Current location is only available in browsers with geolocation.");
      return;
    }

    setLoading(true);
    nav.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place: GeocodeResult = {
            name: "Current location",
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          const nextForecast = await fetchWeatherRecord(place, startDate, endDate);
          setLocation("Current location");
          setForecast(nextForecast);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Weather request failed.");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setMessage("Location permission was denied or unavailable.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function createRecord() {
    if (!forecast) {
      setMessage("Search for weather before saving a record.");
      return;
    }
    const next = [{ ...forecast, id: String(Date.now()) }, ...records];
    await saveRecords(next);
    setMessage("Weather request saved to local storage.");
  }

  async function deleteRecord(id: string) {
    await saveRecords(records.filter((record) => record.id !== id));
    setMessage("Saved weather request deleted.");
  }

  async function updateNotes(id: string) {
    const notes = editingNotes.trim();
    const next = records.map((record) =>
      record.id === id ? { ...record, notes } : record
    );
    await saveRecords(next);
    setEditingId(null);
    setEditingNotes("");
    setMessage("Saved weather request updated.");
  }

  function beginEdit(record: WeatherRecord) {
    setEditingId(record.id);
    setEditingNotes(record.notes);
  }

  function exportJson() {
    const output = JSON.stringify(records, null, 2);
    setMessage(output);
  }

  function exportCsv() {
    const header = "location,startDate,endDate,createdAt,notes,averageHigh";
    const rows = records.map((record) => {
      const averageHigh = average(record.days.map((day) => day.max)).toFixed(1);
      return [
        record.locationName,
        record.startDate,
        record.endDate,
        record.createdAt,
        record.notes,
        averageHigh,
      ]
        .map(csvCell)
        .join(",");
    });
    setMessage([header, ...rows].join("\n"));
  }

  const current = forecast?.days[0];
  const savedCount = records.length;
  const forecastSummary = useMemo(() => {
    if (!forecast) return "Search a city, ZIP code, landmark, or use your browser location.";
    const averageHigh = average(forecast.days.map((day) => day.max)).toFixed(1);
    return `${forecast.locationName} averages ${averageHigh}°F highs for this range.`;
  }, [forecast]);

  return (
    <BloomScreen style={styles.screen}>
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <BloomText variant="label" muted>
              AI Engineer Intern Technical Assessment
            </BloomText>
            <BloomText variant="hero" style={styles.hero}>
              WeatherDesk
            </BloomText>
            <BloomText muted style={styles.subtitle}>
              Built by Anthony for PM Accelerator. PM Accelerator helps product
              professionals grow through education, community, and career support.
            </BloomText>

            <BloomCard style={styles.searchCard}>
              <BloomText variant="section">Search weather</BloomText>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceMuted,
                    color: colors.text,
                  },
                ]}
                placeholder="City, ZIP, landmark, or town"
                placeholderTextColor={colors.muted}
                value={location}
                onChangeText={setLocation}
              />
              <View style={styles.dateRow}>
                <TextInput
                  style={[
                    styles.dateInput,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceMuted,
                      color: colors.text,
                    },
                  ]}
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                />
                <TextInput
                  style={[
                    styles.dateInput,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceMuted,
                      color: colors.text,
                    },
                  ]}
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                />
              </View>
              <View style={styles.actionRow}>
                <BloomButton style={styles.actionButton} onPress={searchWeather} disabled={loading}>
                  {loading ? "Loading..." : "Get weather"}
                </BloomButton>
                <BloomButton
                  style={styles.actionButton}
                  variant="secondary"
                  onPress={useCurrentLocation}
                  disabled={loading}
                >
                  Current location
                </BloomButton>
              </View>
            </BloomCard>

            <BloomCard muted style={styles.summaryCard}>
              <BloomText variant="label" muted>
                User guidance
              </BloomText>
              <BloomText style={styles.summaryText}>{forecastSummary}</BloomText>
              <BloomText muted variant="small" style={styles.summaryText}>
                Check rain chance, wind, and the lowest temperature before travel.
                Those details often matter more than the headline temperature.
              </BloomText>
            </BloomCard>

            {message ? (
              <BloomCard
                muted
                style={[
                  styles.messageCard,
                  { borderColor: message.includes("\n") ? colors.border : colors.primary },
                ]}
              >
                <BloomText variant="small">{message}</BloomText>
              </BloomCard>
            ) : null}

            {forecast && current ? (
              <BloomCard style={styles.weatherCard}>
                <View style={styles.weatherHeader}>
                  <View>
                    <BloomText variant="label" muted>
                      Current weather
                    </BloomText>
                    <BloomText variant="title">{forecast.locationName}</BloomText>
                  </View>
                  <Text style={styles.weatherIcon}>{weatherIcon(current.code)}</Text>
                </View>
                <BloomText variant="hero" style={{ color: colors.primary }}>
                  {Math.round(current.max)}° / {Math.round(current.min)}°F
                </BloomText>
                <BloomText muted>
                  {weatherLabel(current.code)}. Wind up to {Math.round(current.wind)} mph.
                </BloomText>
                <View style={styles.linkRow}>
                  <BloomChip
                    label="Map"
                    onPress={() => openUrl(mapUrl(forecast))}
                  />
                  <BloomChip
                    label="YouTube"
                    onPress={() => openUrl(youtubeUrl(forecast.locationName))}
                  />
                  <BloomChip label="Save request" active onPress={createRecord} />
                </View>
              </BloomCard>
            ) : null}

            {forecast ? (
              <View style={styles.forecastGrid}>
                {forecast.days.slice(0, 5).map((day) => (
                  <View
                    key={day.date}
                    style={[
                      styles.dayCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.dayIcon}>{weatherIcon(day.code)}</Text>
                    <BloomText variant="label">{formatShortDate(day.date)}</BloomText>
                    <BloomText variant="section">
                      {Math.round(day.max)}° / {Math.round(day.min)}°
                    </BloomText>
                    <BloomText muted variant="small">
                      Rain {Math.round(day.rain)}%
                    </BloomText>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.sectionHeader}>
              <BloomText variant="section">Saved requests</BloomText>
              <BloomText muted variant="small">
                {savedCount} stored locally
              </BloomText>
            </View>
            <View style={styles.exportRow}>
              <BloomChip label="Export JSON" onPress={exportJson} />
              <BloomChip label="Export CSV" onPress={exportCsv} />
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isEditing = editingId === item.id;
          return (
            <BloomCard style={styles.recordCard}>
              <View style={styles.recordTop}>
                <View style={styles.recordTitle}>
                  <BloomText variant="section">{item.locationName}</BloomText>
                  <BloomText muted variant="small">
                    {item.startDate} to {item.endDate}
                  </BloomText>
                </View>
                <Text style={styles.recordIcon}>{weatherIcon(item.days[0]?.code ?? 0)}</Text>
              </View>
              <BloomText muted variant="small">
                Saved {new Date(item.createdAt).toLocaleString()}
              </BloomText>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceMuted,
                      color: colors.text,
                    },
                  ]}
                  value={editingNotes}
                  onChangeText={setEditingNotes}
                  placeholder="Add reviewer notes"
                  placeholderTextColor={colors.muted}
                />
              ) : (
                <BloomText style={styles.recordNotes}>
                  {item.notes || "No notes yet."}
                </BloomText>
              )}
              <View style={styles.linkRow}>
                {isEditing ? (
                  <BloomChip label="Save edit" active onPress={() => updateNotes(item.id)} />
                ) : (
                  <BloomChip label="Edit" onPress={() => beginEdit(item)} />
                )}
                <BloomChip label="Map" onPress={() => openUrl(mapUrl(item))} />
                <BloomChip label="Delete" onPress={() => deleteRecord(item.id)} />
              </View>
            </BloomCard>
          );
        }}
        ListEmptyComponent={
          <BloomCard muted style={styles.emptyCard}>
            <BloomText muted>No saved weather requests yet.</BloomText>
          </BloomCard>
        }
        contentContainerStyle={styles.content}
      />
    </BloomScreen>
  );
}

async function geocodeLocation(location: string): Promise<GeocodeResult> {
  const response = await fetch(
    `${OPEN_METEO_GEOCODE}?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
  );
  if (!response.ok) throw new Error("The location lookup failed. Try again.");
  const data = await response.json();
  const place = data.results?.[0];
  if (!place) throw new Error("City or location not found. Try a nearby city or ZIP code.");
  return place;
}

async function fetchWeatherRecord(
  place: GeocodeResult,
  startDate: string,
  endDate: string
): Promise<WeatherRecord> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current_weather: "true",
    daily:
      "weathercode,temperature_2m_max,temperature_2m_min,windspeed_10m_max,precipitation_probability_max",
    temperature_unit: "fahrenheit",
    windspeed_unit: "mph",
    timezone: "auto",
    start_date: startDate,
    end_date: endDate,
  });
  const response = await fetch(`${OPEN_METEO_FORECAST}?${params.toString()}`);
  if (!response.ok) throw new Error("The weather API request failed. Please try later.");
  const data = (await response.json()) as ForecastResponse;
  if (!data.daily?.time?.length) throw new Error("No weather data was returned for that range.");

  return {
    id: "preview",
    locationName: formatPlace(place),
    latitude: place.latitude,
    longitude: place.longitude,
    startDate,
    endDate,
    createdAt: new Date().toISOString(),
    notes: "Created from live Open-Meteo weather data.",
    days: data.daily.time.map((date, index) => ({
      date,
      max: data.daily?.temperature_2m_max[index] ?? 0,
      min: data.daily?.temperature_2m_min[index] ?? 0,
      code: data.daily?.weathercode[index] ?? 0,
      wind: data.daily?.windspeed_10m_max[index] ?? 0,
      rain: data.daily?.precipitation_probability_max[index] ?? 0,
    })),
  };
}

function validateSearch(location: string, startDate: string, endDate: string) {
  if (!location) return "Enter a location first.";
  if (!isDateKey(startDate) || !isDateKey(endDate)) {
    return "Dates must use YYYY-MM-DD format.";
  }
  if (new Date(startDate) > new Date(endDate)) {
    return "Start date must be before or equal to end date.";
  }
  return "";
}

function formatPlace(place: GeocodeResult) {
  return [place.name, place.admin1, place.country].filter(Boolean).join(", ");
}

function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime());
}

function getDateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatShortDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function average(values: number[]) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function mapUrl(record: Pick<WeatherRecord, "latitude" | "longitude">) {
  return `https://www.google.com/maps/search/?api=1&query=${record.latitude},${record.longitude}`;
}

function youtubeUrl(locationName: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${locationName} travel weather`)}`;
}

function openUrl(url: string) {
  Linking.openURL(url).catch(() => {
    if (Platform.OS !== "web") Alert.alert("Unable to open link", url);
  });
}

function weatherIcon(code: number) {
  if ([0, 1].includes(code)) return "☀️";
  if ([2, 3].includes(code)) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "🌧️";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌤️";
}

function weatherLabel(code: number) {
  if ([0, 1].includes(code)) return "Mostly clear";
  if ([2, 3].includes(code)) return "Cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain possible";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow possible";
  if ([95, 96, 99].includes(code)) return "Thunderstorms possible";
  return "Changing conditions";
}

const styles = StyleSheet.create({
  screen: {
    paddingBottom: 0,
  },
  content: {
    paddingBottom: 96,
  },
  hero: {
    marginTop: 4,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 16,
  },
  searchCard: {
    marginBottom: 12,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 15,
    marginTop: 10,
  },
  dateRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  dateInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
  },
  summaryCard: {
    marginBottom: 12,
  },
  summaryText: {
    marginTop: 6,
  },
  messageCard: {
    marginBottom: 12,
    borderWidth: 1,
  },
  weatherCard: {
    marginBottom: 12,
  },
  weatherHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  weatherIcon: {
    fontSize: 44,
  },
  linkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  forecastGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  dayCard: {
    width: "48%",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  dayIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  exportRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  recordCard: {
    marginTop: 10,
  },
  recordTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  recordTitle: {
    flex: 1,
  },
  recordIcon: {
    fontSize: 30,
  },
  recordNotes: {
    marginTop: 8,
  },
  emptyCard: {
    marginTop: 10,
  },
});

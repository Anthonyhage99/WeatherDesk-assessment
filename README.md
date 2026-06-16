# WeatherDesk

WeatherDesk is a web-first weather app I built with Expo Router, React Native, TypeScript, and AsyncStorage. It lets someone check live weather for a place they type in, use their current location, save previous searches, and export the saved data.

## What It Does

- Search by city, town, ZIP/postal code, or landmark.
- Use the browser's current location.
- Show live weather from Open-Meteo.
- Display current conditions, wind, rain chance, and a five-day forecast.
- Save weather searches locally.
- View, edit, and delete saved searches.
- Export saved searches as JSON or CSV.
- Open related Google Maps and YouTube results for a location.

## APIs Used

- Open-Meteo Geocoding API for turning a place name into coordinates.
- Open-Meteo Forecast API for real weather and forecast data.
- Browser Geolocation API for current-location weather.
- Google Maps and YouTube links for extra location context.

## Project Background

I started this from an earlier Expo app I had already built, then changed the main flow into a weather app. I kept the reusable layout pieces that were already working and replaced the home experience with live weather search, saved requests, CRUD actions, and export options.

## How To Run It

Install dependencies:

```bash
npm install
```

Start the web app:

```bash
npm run web
```

Then open the Expo web URL shown in the terminal.

## Notes

No API key is needed. Open-Meteo is free for this use case, so the app should run after installing packages.

# WeatherDesk

WeatherDesk is my submission for the AI Engineer Intern technical assessment. It is built with Expo Router, React Native, TypeScript, and AsyncStorage, and it runs on the web first while still being compatible with Expo mobile previews.

## Completed Assessment

I completed both Tech Assessment #1 and Tech Assessment #2 at an intern level:

- Frontend weather app with location search, current-location lookup, live weather data, weather icons, responsive cards, five-day forecast, and graceful error messages.
- Backend-style persistence using AsyncStorage as a local database layer with create, read, update, and delete operations for saved weather requests.
- Data export to JSON and CSV.
- Additional API integrations through Google Maps and YouTube links for each searched location.

## APIs Used

- Open-Meteo Geocoding API: converts city, ZIP, landmark, or town input into coordinates.
- Open-Meteo Forecast API: returns live current and daily forecast data.
- Browser Geolocation API: lets the user request weather for their current location.
- Google Maps URL integration: opens the saved location on a map.
- YouTube search URL integration: opens travel/weather videos for the selected location.

## Features

- Search by city, town, landmark, or ZIP/postal code.
- Use current browser location.
- Validate location and date range input.
- Show current conditions, wind, rain chance, and five-day forecast.
- Save weather requests locally.
- Read previous saved requests.
- Update reviewer notes on saved records.
- Delete saved records.
- Export saved records as JSON or CSV.
- Includes my name and PM Accelerator informational details in the app header.

## Run Locally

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

No API key is required. Open-Meteo is free and does not require authentication for this assessment use case.

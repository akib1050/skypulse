# SkyPulse

A live weather web app built with Angular. Weather data comes from [Open-Meteo](https://open-meteo.com/), which is free and needs no API key, so there is no backend.

![SkyPulse showing the weather for Dhaka](docs/desktop.png)

| City search | Phone layout (°F) |
| --- | --- |
| ![Search suggestions for "Lond"](docs/search.png) | <img src="docs/mobile.png" alt="SkyPulse on a phone showing London in Fahrenheit" width="280"> |

## Features

- Search for any city, with suggestions as you type
- "Use my location" (browser geolocation)
- Current conditions: temperature, feels-like, humidity, wind, precipitation, UV index, sunrise and sunset
- Next 24 hours and a 7-day forecast
- °C / °F switch
- Refreshes automatically every 10 minutes
- Remembers the last city and unit in the browser

## Run

Requires Node.js 22 or later.

```
npm install
npm start
```

Then open http://localhost:4200.

## Files

| File | Purpose |
| --- | --- |
| `src/app/weather.service.ts` | Calls the Open-Meteo geocoding and forecast APIs |
| `src/app/weather-codes.ts` | Maps weather codes to labels, icons and background themes |
| `src/app/app.ts`, `app.html`, `app.css` | The single page: search, current weather, forecasts |

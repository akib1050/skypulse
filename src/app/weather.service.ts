import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

// Open-Meteo: free, no API key, CORS enabled. https://open-meteo.com
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export interface Place {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

export interface HourForecast {
  time: string; // local ISO, e.g. 2026-12-24T14:00
  temperature: number; // °C
  code: number;
  isDay: boolean;
  rainChance: number; // %
}

export interface DayForecast {
  date: string; // local ISO date
  code: number;
  min: number; // °C
  max: number; // °C
  rainChance: number; // %
}

export interface Weather {
  time: string; // local time at the place
  temperature: number; // °C
  feelsLike: number; // °C
  humidity: number; // %
  precipitation: number; // mm
  windSpeed: number; // km/h
  windDirection: number; // degrees
  code: number;
  isDay: boolean;
  sunrise: string;
  sunset: string;
  uvIndex: number;
  hourly: HourForecast[]; // next 24 hours
  daily: DayForecast[]; // 7 days, today first
}

interface GeocodeResponse {
  results?: {
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }[];
}

interface ForecastResponse {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    precipitation: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    is_day: number[];
    precipitation_probability: (number | null)[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    precipitation_probability_max: (number | null)[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: (number | null)[];
  };
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);

  async searchPlaces(name: string): Promise<Place[]> {
    const response = await firstValueFrom(
      this.http.get<GeocodeResponse>(GEOCODE_URL, {
        params: { name, count: 6, language: 'en', format: 'json' },
      }),
    );
    return (response.results ?? []).map((r) => ({
      name: r.name,
      region: [r.admin1, r.country].filter((part) => part && part !== r.name).join(', '),
      latitude: r.latitude,
      longitude: r.longitude,
    }));
  }

  async getWeather(latitude: number, longitude: number): Promise<Weather> {
    const r = await firstValueFrom(
      this.http.get<ForecastResponse>(FORECAST_URL, {
        params: {
          latitude,
          longitude,
          timezone: 'auto',
          forecast_days: 7,
          current:
            'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,weather_code,is_day',
          hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
          daily:
            'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunrise,sunset,uv_index_max',
        },
      }),
    );

    // Hourly data starts at midnight; keep the 24 hours from the current hour on.
    const currentHour = r.current.time.slice(0, 13) + ':00';
    const start = Math.max(0, r.hourly.time.findIndex((t) => t >= currentHour));
    const hourly = r.hourly.time.slice(start, start + 24).map((time, i) => ({
      time,
      temperature: r.hourly.temperature_2m[start + i],
      code: r.hourly.weather_code[start + i],
      isDay: r.hourly.is_day[start + i] === 1,
      rainChance: r.hourly.precipitation_probability[start + i] ?? 0,
    }));

    const daily = r.daily.time.map((date, i) => ({
      date,
      code: r.daily.weather_code[i],
      min: r.daily.temperature_2m_min[i],
      max: r.daily.temperature_2m_max[i],
      rainChance: r.daily.precipitation_probability_max[i] ?? 0,
    }));

    return {
      time: r.current.time,
      temperature: r.current.temperature_2m,
      feelsLike: r.current.apparent_temperature,
      humidity: r.current.relative_humidity_2m,
      precipitation: r.current.precipitation,
      windSpeed: r.current.wind_speed_10m,
      windDirection: r.current.wind_direction_10m,
      code: r.current.weather_code,
      isDay: r.current.is_day === 1,
      sunrise: r.daily.sunrise[0],
      sunset: r.daily.sunset[0],
      uvIndex: r.daily.uv_index_max[0] ?? 0,
      hourly,
      daily,
    };
  }
}

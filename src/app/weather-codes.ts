// WMO weather interpretation codes, as returned by Open-Meteo.
const CODES: Record<number, { label: string; icon: string; kind: 'clear' | 'cloud' | 'rain' | 'snow' | 'storm' }> = {
  0: { label: 'Clear sky', icon: '☀️', kind: 'clear' },
  1: { label: 'Mainly clear', icon: '🌤️', kind: 'clear' },
  2: { label: 'Partly cloudy', icon: '⛅', kind: 'cloud' },
  3: { label: 'Overcast', icon: '☁️', kind: 'cloud' },
  45: { label: 'Fog', icon: '🌫️', kind: 'cloud' },
  48: { label: 'Freezing fog', icon: '🌫️', kind: 'cloud' },
  51: { label: 'Light drizzle', icon: '🌦️', kind: 'rain' },
  53: { label: 'Drizzle', icon: '🌦️', kind: 'rain' },
  55: { label: 'Heavy drizzle', icon: '🌧️', kind: 'rain' },
  56: { label: 'Freezing drizzle', icon: '🌧️', kind: 'rain' },
  57: { label: 'Freezing drizzle', icon: '🌧️', kind: 'rain' },
  61: { label: 'Light rain', icon: '🌦️', kind: 'rain' },
  63: { label: 'Rain', icon: '🌧️', kind: 'rain' },
  65: { label: 'Heavy rain', icon: '🌧️', kind: 'rain' },
  66: { label: 'Freezing rain', icon: '🌧️', kind: 'rain' },
  67: { label: 'Freezing rain', icon: '🌧️', kind: 'rain' },
  71: { label: 'Light snow', icon: '🌨️', kind: 'snow' },
  73: { label: 'Snow', icon: '🌨️', kind: 'snow' },
  75: { label: 'Heavy snow', icon: '❄️', kind: 'snow' },
  77: { label: 'Snow grains', icon: '🌨️', kind: 'snow' },
  80: { label: 'Light showers', icon: '🌦️', kind: 'rain' },
  81: { label: 'Showers', icon: '🌧️', kind: 'rain' },
  82: { label: 'Violent showers', icon: '🌧️', kind: 'rain' },
  85: { label: 'Snow showers', icon: '🌨️', kind: 'snow' },
  86: { label: 'Heavy snow showers', icon: '❄️', kind: 'snow' },
  95: { label: 'Thunderstorm', icon: '⛈️', kind: 'storm' },
  96: { label: 'Thunderstorm with hail', icon: '⛈️', kind: 'storm' },
  99: { label: 'Thunderstorm with hail', icon: '⛈️', kind: 'storm' },
};

const UNKNOWN = { label: 'Unknown', icon: '❔', kind: 'cloud' as const };

export function weatherLabel(code: number): string {
  return (CODES[code] ?? UNKNOWN).label;
}

export function weatherIcon(code: number, isDay = true): string {
  if (!isDay && code <= 1) return '🌙';
  return (CODES[code] ?? UNKNOWN).icon;
}

/** Background theme for the page. */
export function weatherTheme(code: number, isDay: boolean): string {
  const kind = (CODES[code] ?? UNKNOWN).kind;
  if (kind === 'rain' || kind === 'storm') return 'rain';
  if (!isDay) return 'night';
  return kind === 'clear' ? 'clear' : 'cloud';
}

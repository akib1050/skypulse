import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Place, Weather, WeatherService } from './weather.service';
import { weatherIcon, weatherLabel, weatherTheme } from './weather-codes';

type Unit = 'C' | 'F';

const REFRESH_MS = 10 * 60 * 1000;
const SEARCH_DELAY_MS = 300;
const PLACE_KEY = 'skypulse.place';
const UNIT_KEY = 'skypulse.unit';
const DEFAULT_PLACE: Place = { name: 'Dhaka', region: 'Bangladesh', latitude: 23.7104, longitude: 90.40744 };
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  host: { '[class]': 'theme()' },
})
export class App {
  private readonly weatherService = inject(WeatherService);

  protected readonly query = signal('');
  protected readonly suggestions = signal<Place[]>([]);
  protected readonly place = signal<Place>(load<Place>(PLACE_KEY) ?? DEFAULT_PLACE);
  protected readonly weather = signal<Weather | null>(null);
  protected readonly unit = signal<Unit>(load<Unit>(UNIT_KEY) === 'F' ? 'F' : 'C');
  protected readonly loading = signal(false);
  protected readonly locating = signal(false);
  protected readonly error = signal('');
  protected readonly updatedAt = signal('');

  protected readonly theme = computed(() => {
    const w = this.weather();
    return w ? weatherTheme(w.code, w.isDay) : 'clear';
  });

  protected readonly icon = weatherIcon;
  protected readonly label = weatherLabel;

  private searchTimer?: ReturnType<typeof setTimeout>;
  private searchId = 0;
  private weatherId = 0;

  constructor() {
    this.refresh();
    const timer = setInterval(() => this.refresh(), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  // ---- Search ----

  protected onQueryInput(value: string): void {
    this.query.set(value);
    clearTimeout(this.searchTimer);
    const id = ++this.searchId;

    const name = value.trim();
    if (name.length < 2) {
      this.suggestions.set([]);
      return;
    }

    this.searchTimer = setTimeout(async () => {
      try {
        const places = await this.weatherService.searchPlaces(name);
        if (id === this.searchId) this.suggestions.set(places);
      } catch {
        if (id === this.searchId) this.suggestions.set([]);
      }
    }, SEARCH_DELAY_MS);
  }

  /** Enter in the search box: take the first suggestion, or look the name up directly. */
  protected async submitSearch(event: Event): Promise<void> {
    event.preventDefault();
    const first = this.suggestions()[0];
    if (first) {
      this.selectPlace(first);
      return;
    }

    const name = this.query().trim();
    if (name.length < 2) return;
    clearTimeout(this.searchTimer);
    this.searchId++;
    try {
      const places = await this.weatherService.searchPlaces(name);
      if (places.length > 0) this.selectPlace(places[0]);
      else this.error.set(`No place found for "${name}".`);
    } catch {
      this.error.set('Search failed. Check your connection and try again.');
    }
  }

  protected selectPlace(place: Place): void {
    clearTimeout(this.searchTimer);
    this.searchId++;
    this.query.set('');
    this.suggestions.set([]);
    this.place.set(place);
    save(PLACE_KEY, place);
    this.refresh();
  }

  protected useMyLocation(): void {
    if (!navigator.geolocation) {
      this.error.set('This browser does not support location.');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.locating.set(false);
        const { latitude, longitude } = position.coords;
        this.selectPlace({
          name: 'My location',
          region: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
          latitude,
          longitude,
        });
      },
      () => {
        this.locating.set(false);
        this.error.set('Could not get your location. Allow location access and try again.');
      },
      { timeout: 10000 },
    );
  }

  // ---- Weather ----

  protected async refresh(): Promise<void> {
    const id = ++this.weatherId;
    const place = this.place();
    this.loading.set(true);
    this.error.set('');
    try {
      const weather = await this.weatherService.getWeather(place.latitude, place.longitude);
      if (id !== this.weatherId) return; // a newer request replaced this one
      this.weather.set(weather);
      this.updatedAt.set(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    } catch {
      if (id !== this.weatherId) return;
      this.error.set('Could not load the weather. Check your connection and try again.');
    } finally {
      if (id === this.weatherId) this.loading.set(false);
    }
  }

  protected setUnit(unit: Unit): void {
    this.unit.set(unit);
    save(UNIT_KEY, unit);
  }

  // ---- Formatting (API values are metric) ----

  protected temp(celsius: number): number {
    return Math.round(this.unit() === 'C' ? celsius : (celsius * 9) / 5 + 32);
  }

  protected wind(kmh: number): string {
    return this.unit() === 'C' ? `${Math.round(kmh)} km/h` : `${Math.round(kmh / 1.609)} mph`;
  }

  protected compass(degrees: number): string {
    return COMPASS[Math.round(degrees / 45) % 8];
  }

  /** "2026-12-24T14:00" -> "2 PM" */
  protected hour(isoTime: string): string {
    const h = Number(isoTime.slice(11, 13));
    return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;
  }

  /** "2026-12-24T06:37" -> "6:37 AM" */
  protected clock(isoTime: string): string {
    const h = Number(isoTime.slice(11, 13));
    return `${h % 12 === 0 ? 12 : h % 12}:${isoTime.slice(14, 16)} ${h < 12 ? 'AM' : 'PM'}`;
  }

  /** "2026-12-24" -> "Thu" */
  protected weekday(isoDate: string): string {
    return new Date(isoDate + 'T00:00').toLocaleDateString('en', { weekday: 'short' });
  }

  /** "2026-12-24T14:15" -> "Thursday, December 24" */
  protected longDate(isoTime: string): string {
    return new Date(isoTime).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
  }
}

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode etc.): the app still works, it just won't remember.
  }
}

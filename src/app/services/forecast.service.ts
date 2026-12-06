import { Injectable, computed, signal } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';

type ForecastStatus = 'idle' | 'loading' | 'ready' | 'error';

const ZLIN_COORDINATES = { latitude: 49.2244, longitude: 17.6628 };

export function getUpgradeMultiplier(temperatureCelsius: number | null): number {
  if (temperatureCelsius === null) {
    return 1;
  }

  return Math.min(2, Math.max(0.5, 1 + temperatureCelsius / 30));
}

@Injectable({ providedIn: 'root' })
export class ForecastService {
  readonly temperatureCelsius = signal<number | null>(null);
  readonly status = signal<ForecastStatus>('idle');
  readonly errorMessage = signal<string | null>(null);
  readonly usingFallbackLocation = signal(false);
  readonly upgradeMultiplier = computed(() => getUpgradeMultiplier(this.temperatureCelsius()));

  async refresh(): Promise<void> {
    if (this.status() === 'loading') {
      return;
    }

    this.status.set('loading');
    this.errorMessage.set(null);
    this.usingFallbackLocation.set(false);

    try {
      const position = await this.getDevicePosition();
      const params = new URLSearchParams({
        latitude: String(position.latitude),
        longitude: String(position.longitude),
        current: 'temperature_2m',
        timezone: 'auto',
      });
      let response: Response;

      try {
        response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      } catch {
        throw new Error('Počasí se nepodařilo načíst. Zkontroluj připojení k internetu.');
      }

      if (!response.ok) {
        throw new Error('Služba počasí momentálně není dostupná. Zkus to později.');
      }

      const temperature = this.readTemperature(await response.json());
      this.temperatureCelsius.set(temperature);
      this.status.set('ready');
    } catch (error) {
      this.errorMessage.set(this.getErrorMessage(error));
      this.status.set('error');
    }
  }

  private async getDevicePosition(): Promise<{
  latitude: number;
  longitude: number;
  }> {
  try {
    const permissions = await Geolocation.checkPermissions();

    console.log('[GPS] Opravneni:', permissions);

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      maximumAge: 300_000,
      timeout: 60_000,
      enableLocationFallback: true,
    });

    console.log('[GPS] Pozice:', position);

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };

  } catch (error: unknown) {
    console.error('[GPS] Chyba:', error);

    if (error instanceof Error) {
      console.error('[GPS] Message:', error.message);
      console.error('[GPS] Stack:', error.stack);
    }
      this.usingFallbackLocation.set(true);
     return ZLIN_COORDINATES;
  }
}

  private readTemperature(payload: unknown): number {
    if (typeof payload !== 'object' || payload === null || !('current' in payload)) {
      throw new Error('Služba počasí vrátila neplatná data.');
    }

    const current = payload.current;
    if (
      typeof current !== 'object' ||
      current === null ||
      !('temperature_2m' in current) ||
      typeof current.temperature_2m !== 'number' ||
      !Number.isFinite(current.temperature_2m)
    ) {
      throw new Error('Služba počasí vrátila neplatnou teplotu.');
    }

    return current.temperature_2m;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Počasí se nepodařilo načíst. Zkus to znovu.';
  }
}

import { TestBed } from '@angular/core/testing';
import { Geolocation, type Position } from '@capacitor/geolocation';

import { ForecastService, getUpgradeMultiplier } from './forecast.service';

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: { getCurrentPosition: vi.fn() },
}));

describe('ForecastService', () => {
  beforeEach(() => {
    vi.mocked(Geolocation.getCurrentPosition).mockReset();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('clamps the temperature multiplier between 0.5x and 2x', () => {
    expect(getUpgradeMultiplier(null)).toBe(1);
    expect(getUpgradeMultiplier(-30)).toBe(0.5);
    expect(getUpgradeMultiplier(15)).toBe(1.5);
    expect(getUpgradeMultiplier(30)).toBe(2);
    expect(getUpgradeMultiplier(60)).toBe(2);
  });

  it('uses the device location to load the current Open-Meteo temperature', async () => {
    const position = {
      timestamp: Date.now(),
      coords: {
        latitude: 49.2,
        longitude: 17.7,
        accuracy: 10,
        altitudeAccuracy: null,
        altitude: null,
        speed: null,
        heading: null,
        magneticHeading: null,
        trueHeading: null,
        headingAccuracy: null,
        course: null,
      },
    } satisfies Position;
    const getCurrentPosition = vi.mocked(Geolocation.getCurrentPosition).mockResolvedValue(position);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ current: { temperature_2m: 15 } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const forecast = TestBed.inject(ForecastService);

    await forecast.refresh();

    expect(getCurrentPosition).toHaveBeenCalledWith({
      enableHighAccuracy: false,
      maximumAge: 300_000,
      timeout: 60_000,
      enableLocationFallback: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('latitude=49.2'));
    expect(forecast.temperatureCelsius()).toBe(15);
    expect(forecast.upgradeMultiplier()).toBe(1.5);
    expect(forecast.status()).toBe('ready');
    expect(forecast.usingFallbackLocation()).toBe(false);
  });

  it('uses Zlín coordinates when device location cannot be obtained', async () => {
    vi.mocked(Geolocation.getCurrentPosition).mockRejectedValue(new Error('Permission denied'));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ current: { temperature_2m: 12 } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const forecast = TestBed.inject(ForecastService);

    await forecast.refresh();

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('latitude=49.2244'));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('longitude=17.6628'));
    expect(forecast.usingFallbackLocation()).toBe(true);
    expect(forecast.temperatureCelsius()).toBe(12);
    expect(forecast.status()).toBe('ready');
  });

  it('uses Zlín coordinates when device location times out', async () => {
    vi.mocked(Geolocation.getCurrentPosition).mockRejectedValue(new Error('Location request timed out'));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ current: { temperature_2m: 12 } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const forecast = TestBed.inject(ForecastService);

    await forecast.refresh();

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('latitude=49.2244'));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('longitude=17.6628'));
    expect(forecast.usingFallbackLocation()).toBe(true);
    expect(forecast.status()).toBe('ready');
  });
});

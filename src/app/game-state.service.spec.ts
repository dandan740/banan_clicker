import { TestBed } from '@angular/core/testing';

import { GameStateService } from './game-state.service';
import { FirebaseGameSyncService } from './services/firebase-game-sync.service';
import { ForecastService } from './services/forecast.service';

describe('GameStateService persistence', () => {
  const firebaseSyncMock = {
    load: vi.fn<() => Promise<unknown | null>>().mockResolvedValue(null),
    save: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    localStorage.clear();
    firebaseSyncMock.load.mockReset().mockResolvedValue(null);
    firebaseSyncMock.save.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [{ provide: FirebaseGameSyncService, useValue: firebaseSyncMock }],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('restores the banana balance and purchased upgrades after reloading', async () => {
    const game = TestBed.inject(GameStateService);
    for (let click = 0; click < 25; click += 1) {
      game.clickBanana();
    }
    game.buyUpgrade('gardening-gloves');
    game.clickBanana();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: FirebaseGameSyncService, useValue: firebaseSyncMock }],
    });
    const restoredGame = TestBed.inject(GameStateService);

    expect(restoredGame.bananaCount()).toBe(2);
    expect(restoredGame.bananasPerClick()).toBe(2);
    expect(restoredGame.upgrades()[0].level).toBe(1);
  });

  it('migrates existing saves by initializing new upgrade levels to zero', () => {
    localStorage.setItem(
      'banana-clicker.save.v1',
      JSON.stringify({
        bananaCount: 123,
        upgradeLevels: { 'gardening-gloves': 1, 'banana-tree': 2, orchard: 3 },
      }),
    );

    const game = TestBed.inject(GameStateService);

    expect(game.bananaCount()).toBe(123);
    expect(
      game
        .upgrades()
        .slice(3)
        .map((upgrade) => upgrade.level),
    ).toEqual([0, 0, 0]);
  });

  it('ignores a malformed save and starts with a new game', () => {
    localStorage.setItem('banana-clicker.save.v1', '{invalid');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const game = TestBed.inject(GameStateService);

    expect(game.bananaCount()).toBe(0);
    expect(game.bananasPerClick()).toBe(1);
    expect(warning).toHaveBeenCalled();
  });

  it('restores a valid Firestore save and caches it locally', async () => {
    firebaseSyncMock.load.mockResolvedValue({
      bananaCount: 45,
      upgradeLevels: { 'gardening-gloves': 1, 'banana-tree': 2, orchard: 0 },
      updatedAt: '2026-12-05T00:00:00.000Z',
    });
    const game = TestBed.inject(GameStateService);

    await vi.waitFor(() => expect(game.syncStatus()).toBe('synced'));

    expect(game.bananaCount()).toBe(45);
    expect(game.bananasPerClick()).toBe(2);
    expect(JSON.parse(localStorage.getItem('banana-clicker.save.v1') ?? '{}')).toMatchObject({
      bananaCount: 45,
      upgradeLevels: { 'gardening-gloves': 1, 'banana-tree': 2, orchard: 0 },
    });
    expect(firebaseSyncMock.save).not.toHaveBeenCalled();
  });

  it('uploads the local save when there is no Firestore document', async () => {
    const game = TestBed.inject(GameStateService);
    game.clickBanana();

    await vi.waitFor(() =>
      expect(firebaseSyncMock.save).toHaveBeenCalledWith({
        bananaCount: 1,
        upgradeLevels: {
          'gardening-gloves': 0,
          'banana-tree': 0,
          orchard: 0,
          farm: 0,
          mine: 0,
          factory: 0,
        },
      }),
    );

    expect(game.bananaCount()).toBe(1);
  });

  it('scales purchased upgrade production with the weather multiplier', () => {
    const game = TestBed.inject(GameStateService);
    const forecast = TestBed.inject(ForecastService);
    forecast.temperatureCelsius.set(30);
    game.bananaCount.set(25);

    game.buyUpgrade('gardening-gloves');

    expect(game.upgradeMultiplier()).toBe(2);
    expect(game.bananasPerClick()).toBe(3);
  });

  it('adds income from the farm, mine, and factory and saves their levels', () => {
    const game = TestBed.inject(GameStateService);
    const forecast = TestBed.inject(ForecastService);
    game.bananaCount.set(31_000);

    game.buyUpgrade('farm');
    game.buyUpgrade('mine');
    game.buyUpgrade('factory');

    expect(game.bananasPerSecond()).toBe(310);
    forecast.temperatureCelsius.set(30);
    expect(game.bananasPerSecond()).toBe(620);
    expect(JSON.parse(localStorage.getItem('banana-clicker.save.v1') ?? '{}').upgradeLevels).toMatchObject({
      farm: 1,
      mine: 1,
      factory: 1,
    });
  });
});

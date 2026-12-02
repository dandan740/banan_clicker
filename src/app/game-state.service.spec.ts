import { TestBed } from '@angular/core/testing';

import { GameStateService } from './game-state.service';

describe('GameStateService persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('restores the banana balance and purchased upgrades after reloading', () => {
    const game = TestBed.inject(GameStateService);
    for (let click = 0; click < 25; click += 1) {
      game.clickBanana();
    }
    game.buyUpgrade('gardening-gloves');
    game.clickBanana();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const restoredGame = TestBed.inject(GameStateService);

    expect(restoredGame.bananaCount()).toBe(2);
    expect(restoredGame.bananasPerClick()).toBe(2);
    expect(restoredGame.upgrades()[0].level).toBe(1);
  });

  it('ignores a malformed save and starts with a new game', () => {
    localStorage.setItem('banana-clicker.save.v1', '{invalid');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const game = TestBed.inject(GameStateService);

    expect(game.bananaCount()).toBe(0);
    expect(game.bananasPerClick()).toBe(1);
    expect(warning).toHaveBeenCalled();
  });
});

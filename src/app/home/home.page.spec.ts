import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FirebaseGameSyncService } from '../services/firebase-game-sync.service';

import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: FirebaseGameSyncService,
          useValue: { load: vi.fn().mockResolvedValue(null), save: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    });
    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('adds bananas when the banana is tapped', () => {
    component.clickBanana();

    expect(component.game.bananaCount()).toBe(1);
  });

  it('purchases an affordable upgrade and increases bananas per click', () => {
    component.game.bananaCount.set(25);

    component.game.buyUpgrade('gardening-gloves');

    expect(component.game.bananaCount()).toBe(0);
    expect(component.game.bananasPerClick()).toBe(2);
  });

  it('does not purchase an upgrade the player cannot afford', () => {
    component.game.buyUpgrade('gardening-gloves');

    expect(component.game.bananaCount()).toBe(0);
    expect(component.game.bananasPerClick()).toBe(1);
  });
});

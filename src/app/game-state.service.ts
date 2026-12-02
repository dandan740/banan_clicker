import { Injectable, computed, signal } from '@angular/core';
import type { OnDestroy } from '@angular/core';

export type UpgradeId = 'gardening-gloves' | 'banana-tree' | 'orchard';

const SAVE_KEY = 'banana-clicker.save.v1';
const DEFAULT_UPGRADE_LEVELS: Record<UpgradeId, number> = {
  'gardening-gloves': 0,
  'banana-tree': 0,
  orchard: 0,
};

interface GameSave {
  bananaCount: number;
  upgradeLevels: Record<UpgradeId, number>;
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

interface Upgrade {
  id: UpgradeId;
  name: string;
  description: string;
  icon: string;
  baseCost: number;
  priceGrowth: number;
}

@Injectable({ providedIn: 'root' })
export class GameStateService implements OnDestroy {
  readonly bananaCount = signal(0);
  private readonly upgradeLevels = signal<Record<UpgradeId, number>>({ ...DEFAULT_UPGRADE_LEVELS });

  readonly bananasPerClick = computed(() => 1 + this.upgradeLevels()['gardening-gloves']);
  readonly bananasPerSecond = computed(() => this.upgradeLevels()['banana-tree'] + this.upgradeLevels().orchard * 5);
  readonly upgrades = computed(() =>
    this.upgradeCatalog.map((upgrade) => ({
      ...upgrade,
      level: this.upgradeLevels()[upgrade.id],
      cost: this.upgradeCost(upgrade),
    })),
  );

  private readonly upgradeCatalog: Upgrade[] = [
    {
      id: 'gardening-gloves',
      name: 'Pěstitelské rukavice',
      description: '+1 banán za klik',
      icon: '🧤',
      baseCost: 25,
      priceGrowth: 1.6,
    },
    {
      id: 'banana-tree',
      name: 'Banánovník',
      description: '+1 banán každou sekundu',
      icon: '🌱',
      baseCost: 60,
      priceGrowth: 1.65,
    },
    {
      id: 'orchard',
      name: 'Malý banánový sad',
      description: '+5 banánů každou sekundu',
      icon: '🌳',
      baseCost: 250,
      priceGrowth: 1.7,
    },
  ];

  private incomeTimer: number;

  constructor() {
    this.loadGame();
    this.incomeTimer = window.setInterval(() => {
      const income = this.bananasPerSecond();
      if (income > 0) {
        this.bananaCount.update((count) => count + income);
        this.saveGame();
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    window.clearInterval(this.incomeTimer);
  }

  clickBanana(): void {
    this.bananaCount.update((count) => count + this.bananasPerClick());
    this.saveGame();
  }

  buyUpgrade(id: UpgradeId): void {
    const upgrade = this.upgradeCatalog.find((item) => item.id === id);
    if (!upgrade) {
      return;
    }

    const cost = this.upgradeCost(upgrade);
    if (this.bananaCount() < cost) {
      return;
    }

    this.bananaCount.update((count) => count - cost);
    this.upgradeLevels.update((levels) => ({
      ...levels,
      [id]: levels[id] + 1,
    }));
    this.saveGame();
  }

  private upgradeCost(upgrade: Upgrade): number {
    return Math.floor(upgrade.baseCost * upgrade.priceGrowth ** this.upgradeLevels()[upgrade.id]);
  }

  private loadGame(): void {
    let serializedSave: string | null;
    try {
      serializedSave = window.localStorage.getItem(SAVE_KEY);
    } catch (error) {
      console.error('Unable to read the saved game from local storage.', error);
      return;
    }

    if (serializedSave === null) {
      return;
    }

    let save: unknown;
    try {
      save = JSON.parse(serializedSave);
    } catch (error) {
      console.warn('The saved game is invalid and will be ignored.', error);
      return;
    }

    if (!this.isGameSave(save)) {
      console.warn('The saved game has an unsupported format and will be ignored.');
      return;
    }

    this.bananaCount.set(save.bananaCount);
    this.upgradeLevels.set(save.upgradeLevels);
  }

  private saveGame(): void {
    const save: GameSave = {
      bananaCount: this.bananaCount(),
      upgradeLevels: this.upgradeLevels(),
    };

    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (error) {
      console.error('Unable to save the game to local storage.', error);
    }
  }

  private isGameSave(value: unknown): value is GameSave {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const save = value as { bananaCount?: unknown; upgradeLevels?: unknown };
    if (!isNonNegativeSafeInteger(save.bananaCount)) {
      return false;
    }

    const levels = save['upgradeLevels'];
    if (typeof levels !== 'object' || levels === null || Array.isArray(levels)) {
      return false;
    }

    return (Object.keys(DEFAULT_UPGRADE_LEVELS) as UpgradeId[]).every((id) => {
      const level = (levels as Partial<Record<UpgradeId, unknown>>)[id];
      return isNonNegativeSafeInteger(level);
    });
  }
}

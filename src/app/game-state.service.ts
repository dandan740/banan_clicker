import { Injectable, computed, inject, signal } from '@angular/core';
import type { OnDestroy } from '@angular/core';

import { FirebaseGameSyncService } from './services/firebase-game-sync.service';
import { ForecastService } from './services/forecast.service';

export type UpgradeId = 'gardening-gloves' | 'banana-tree' | 'orchard' | 'farm' | 'mine' | 'factory';

const SAVE_KEY = 'banana-clicker.save.v1';
const CLOUD_SAVE_INTERVAL_MS = 30000;
const LEGACY_UPGRADE_IDS: UpgradeId[] = ['gardening-gloves', 'banana-tree', 'orchard'];
const DEFAULT_UPGRADE_LEVELS: Record<UpgradeId, number> = {
  'gardening-gloves': 0,
  'banana-tree': 0,
  orchard: 0,
  farm: 0,
  mine: 0,
  factory: 0,
};

export interface GameSave {
  bananaCount: number;
  upgradeLevels: Record<UpgradeId, number>;
}

type SyncStatus = 'syncing' | 'synced' | 'error';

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
  clickBonus: number;
  productionPerSecond: number;
}

@Injectable({ providedIn: 'root' })
export class GameStateService implements OnDestroy {
  readonly bananaCount = signal(0);
  readonly ready = signal(false);
  readonly syncStatus = signal<SyncStatus>('syncing');
  private readonly upgradeLevels = signal<Record<UpgradeId, number>>({ ...DEFAULT_UPGRADE_LEVELS });
  private readonly forecast = inject(ForecastService);
  private readonly firebaseSync = inject(FirebaseGameSyncService);

  readonly upgradeMultiplier = this.forecast.upgradeMultiplier;
  readonly bananasPerClick = computed(() => {
    const clickBonus = this.upgradeCatalog.reduce(
      (total, upgrade) => total + upgrade.clickBonus * this.upgradeLevels()[upgrade.id],
      0,
    );
    return Math.round(1 + clickBonus * this.upgradeMultiplier());
  });
  readonly bananasPerSecond = computed(() =>
    Math.round(
      this.upgradeCatalog.reduce(
        (total, upgrade) => total + upgrade.productionPerSecond * this.upgradeLevels()[upgrade.id],
        0,
      ) * this.upgradeMultiplier(),
    ),
  );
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
      clickBonus: 1,
      productionPerSecond: 0,
    },
    {
      id: 'banana-tree',
      name: 'Banánovník',
      description: '+1 banán každou sekundu',
      icon: '🌱',
      baseCost: 60,
      priceGrowth: 1.65,
      clickBonus: 0,
      productionPerSecond: 1,
    },
    {
      id: 'orchard',
      name: 'Malý banánový sad',
      description: '+5 banánů každou sekundu',
      icon: '🌳',
      baseCost: 250,
      priceGrowth: 1.7,
      clickBonus: 0,
      productionPerSecond: 5,
    },
    {
      id: 'farm',
      name: 'Farma',
      description: '+10 banánů každou sekundu',
      icon: '🌾',
      baseCost: 1000,
      priceGrowth: 1.8,
      clickBonus: 0,
      productionPerSecond: 10,
    },
    {
      id: 'mine',
      name: 'Důl',
      description: '+50 banánů každou sekundu',
      icon: '⛏️',
      baseCost: 5000,
      priceGrowth: 1.9,
      clickBonus: 0,
      productionPerSecond: 50,
    },
    {
      id: 'factory',
      name: 'Továrna',
      description: '+250 banánů každou sekundu',
      icon: '🏭',
      baseCost: 25000,
      priceGrowth: 2,
      clickBonus: 0,
      productionPerSecond: 250,
    },
  ];

  private incomeTimer: number | undefined;
  private cloudSaveTimer: number | undefined;
  private localRevision = 0;
  private cloudReady = false;
  private lastCloudSaveAt = 0;
  private cloudWriteQueue: Promise<void> = Promise.resolve();
  private syncInitialization: Promise<void> | null = null;
  private readonly handleOnline = (): void => this.retrySync();

  constructor() {
    this.loadGame();
    window.addEventListener('online', this.handleOnline);
    this.retrySync();
  }

  ngOnDestroy(): void {
    if (this.incomeTimer !== undefined) {
      window.clearInterval(this.incomeTimer);
    }
    if (this.cloudSaveTimer !== undefined) {
      window.clearTimeout(this.cloudSaveTimer);
    }
    window.removeEventListener('online', this.handleOnline);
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

    let serializedSaveValue: unknown;
    try {
      serializedSaveValue = JSON.parse(serializedSave);
    } catch (error) {
      console.warn('The saved game is invalid and will be ignored.', error);
      return;
    }

    const save = this.parseGameSave(serializedSaveValue);
    if (save === null) {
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

    this.localRevision += 1;
    this.scheduleCloudSave();
  }

  private async initializeCloudSync(): Promise<void> {
    const revisionAtStart = this.localRevision;
    try {
      const remoteSave = await this.firebaseSync.load();
      this.cloudReady = true;

      if (this.localRevision !== revisionAtStart) {
        await this.writeCloudSave(this.currentSave());
      } else {
        const validRemoteSave = remoteSave === null ? null : this.parseGameSave(remoteSave);
        if (validRemoteSave !== null) {
          this.applySave(validRemoteSave);
          this.writeLocalSave(validRemoteSave);
        } else {
          if (remoteSave !== null) {
            console.warn('The Firestore game save is invalid and will be replaced.');
          }
          await this.writeCloudSave(this.currentSave());
        }
      }

      if (this.localRevision === revisionAtStart) {
        this.syncStatus.set('synced');
      } else {
        this.scheduleCloudSave();
      }
    } catch (error) {
      console.error('Unable to synchronize the game with Firestore.', error);
      this.syncStatus.set('error');
    } finally {
      this.ready.set(true);
      this.startIncomeTimer();
    }
  }

  private startIncomeTimer(): void {
    if (this.incomeTimer !== undefined) {
      return;
    }

    this.incomeTimer = window.setInterval(() => {
      const income = this.bananasPerSecond();
      if (income > 0) {
        this.bananaCount.update((count) => count + income);
        this.saveGame();
      }
    }, 1000);
  }

  private scheduleCloudSave(): void {
    if (!this.cloudReady || this.cloudSaveTimer !== undefined) {
      return;
    }

    this.syncStatus.set('syncing');
    const delay = Math.max(0, CLOUD_SAVE_INTERVAL_MS - (Date.now() - this.lastCloudSaveAt));
    this.cloudSaveTimer = window.setTimeout(() => {
      this.cloudSaveTimer = undefined;
      void this.flushCloudSave();
    }, delay);
  }

  private async flushCloudSave(): Promise<void> {
    const revision = this.localRevision;
    try {
      await this.writeCloudSave(this.currentSave());
      if (revision === this.localRevision) {
        this.syncStatus.set('synced');
      }
    } catch (error) {
      console.error('Unable to synchronize the game with Firestore.', error);
      this.syncStatus.set('error');
    }
  }

  retrySync(): void {
    this.syncStatus.set('syncing');
    if (this.cloudReady) {
      this.scheduleCloudSave();
      return;
    }

    if (this.syncInitialization === null) {
      this.syncInitialization = this.initializeCloudSync().finally(() => {
        this.syncInitialization = null;
      });
    }
  }

  private writeCloudSave(save: GameSave): Promise<void> {
    const write = this.cloudWriteQueue.then(async () => {
      await this.firebaseSync.save(save);
      this.lastCloudSaveAt = Date.now();
    });
    this.cloudWriteQueue = write.catch(() => {});
    return write;
  }

  private currentSave(): GameSave {
    return {
      bananaCount: this.bananaCount(),
      upgradeLevels: this.upgradeLevels(),
    };
  }

  private applySave(save: GameSave): void {
    this.bananaCount.set(save.bananaCount);
    this.upgradeLevels.set(save.upgradeLevels);
  }

  private writeLocalSave(save: GameSave): void {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (error) {
      console.error('Unable to cache the Firestore game save locally.', error);
    }
  }

  private parseGameSave(value: unknown): GameSave | null {
    if (typeof value !== 'object' || value === null) {
      return null;
    }

    const save = value as { bananaCount?: unknown; upgradeLevels?: unknown };
    if (!isNonNegativeSafeInteger(save.bananaCount)) {
      return null;
    }

    const levels = save['upgradeLevels'];
    if (typeof levels !== 'object' || levels === null || Array.isArray(levels)) {
      return null;
    }

    const normalizedLevels = { ...DEFAULT_UPGRADE_LEVELS };
    for (const id of Object.keys(DEFAULT_UPGRADE_LEVELS) as UpgradeId[]) {
      const level = (levels as Partial<Record<UpgradeId, unknown>>)[id];
      if (level === undefined) {
        if (LEGACY_UPGRADE_IDS.includes(id)) {
          return null;
        }
        continue;
      }
      if (!isNonNegativeSafeInteger(level)) {
        return null;
      }
      normalizedLevels[id] = level;
    }

    return { bananaCount: save.bananaCount, upgradeLevels: normalizedLevels };
  }
}

import { Injectable, computed, signal } from '@angular/core';
import type { OnDestroy } from '@angular/core';

export type UpgradeId = 'gardening-gloves' | 'banana-tree' | 'orchard';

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
  private readonly upgradeLevels = signal<Record<UpgradeId, number>>({
    'gardening-gloves': 0,
    'banana-tree': 0,
    orchard: 0,
  });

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
    this.incomeTimer = window.setInterval(() => {
      const income = this.bananasPerSecond();
      if (income > 0) {
        this.bananaCount.update((count) => count + income);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    window.clearInterval(this.incomeTimer);
  }

  clickBanana(): void {
    this.bananaCount.update((count) => count + this.bananasPerClick());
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
  }

  private upgradeCost(upgrade: Upgrade): number {
    return Math.floor(upgrade.baseCost * upgrade.priceGrowth ** this.upgradeLevels()[upgrade.id]);
  }
}

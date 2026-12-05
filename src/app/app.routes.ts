import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'upgrades',
    loadComponent: () => import('./upgrade/upgrade.page').then((m) => m.UpgradePage),
  },
  {
    path: 'predpoved',
    loadComponent: () => import('./predpoved/predpoved.page').then((m) => m.PredpovedPage),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];

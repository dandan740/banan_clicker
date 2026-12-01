import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { GameStateService } from '../game-state.service';

@Component({
  selector: 'app-upgrade',
  templateUrl: './upgrade.page.html',
  styleUrls: ['./upgrade.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, RouterLink, RouterLinkActive],
})
export class UpgradePage {
  readonly game = inject(GameStateService);
}

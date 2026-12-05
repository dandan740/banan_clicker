import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { ForecastService } from '../services/forecast.service';

@Component({
  selector: 'app-predpoved',
  templateUrl: './predpoved.page.html',
  styleUrls: ['./predpoved.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, RouterLink, RouterLinkActive],
})
export class PredpovedPage {
  readonly predpoved = inject(ForecastService);
}

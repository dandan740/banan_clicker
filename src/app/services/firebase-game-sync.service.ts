import { Injectable, inject } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firestore } from '../firebase.client';
import type { GameSave } from '../game-state.service';

import { FirebaseAuthService } from './firebase-auth.service';

@Injectable({ providedIn: 'root' })
export class FirebaseGameSyncService {
  private readonly auth = inject(FirebaseAuthService);

  async load(): Promise<unknown | null> {
    const userId = await this.auth.initialize();
    const snapshot = await getDoc(doc(firestore, 'players', userId));

    return snapshot.exists() ? snapshot.data() : null;
  }

  async save(save: GameSave): Promise<void> {
    const userId = await this.auth.initialize();
    await setDoc(doc(firestore, 'players', userId), {
      ...save,
      updatedAt: serverTimestamp(),
    });
  }
}

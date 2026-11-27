import { InjectionToken } from '@angular/core';
import PocketBase from 'pocketbase';
import { environment } from '../../../../../environments/environment';

export const POCKETBASE_CLIENT = new InjectionToken<PocketBase>('POCKETBASE_CLIENT', {
  providedIn: 'root',
  factory: () => new PocketBase(environment.pocketbaseUrl)
});
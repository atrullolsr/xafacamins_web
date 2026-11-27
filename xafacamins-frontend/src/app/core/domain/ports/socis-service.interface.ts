import { InjectionToken, Signal } from '@angular/core';
import { User } from '../models/user.model';

export interface ISocisService {
  socis: Signal<User[]>;
  carregarSocis(): Promise<void>;
  guardarSoci(idUsuari: number | string, sociData: Partial<User>): Promise<User>;
  eliminarSoci(idUsuari: number | string): Promise<void>;
}

export const SOCIS_SERVICE = new InjectionToken<ISocisService>('SOCIS_SERVICE');
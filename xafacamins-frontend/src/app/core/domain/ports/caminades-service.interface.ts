import { InjectionToken, Signal } from '@angular/core';
import { Caminada } from '../models/caminada.model';
import { User } from '../models/user.model';
import { AssistenciaCaminada } from '../models/assistencia-caminada.model';

export interface ICaminadesService {
  caminades: Signal<Caminada[]>;
  socis: Signal<User[]>;
  carregant: Signal<boolean>;

  carregarCaminades(): Promise<void>;
  getAssistenciesSoci(sociId: string | number): Promise<string[]>;
  getCaminades(): Promise<Caminada[]>;
  getAssistentsByCaminadaId(caminadaId: string): Promise<string[]>;

  getCaminadaById(idCaminada: string): Promise<Caminada | null>;
  guardarCaminada(idCaminada: string, dades: Partial<Caminada>): Promise<Caminada>;
  eliminarCaminada(idCaminada: string): Promise<void>;

  toggleAssistencia(idCaminada: string, userId: string | number): Promise<void>;
  actualitzarDadesReals(idCaminada: string, distanciaReal: number, tempsRealMinuts: number): Promise<void>;
  getAssistenciesCaminada(idCaminada: string): Promise<AssistenciaCaminada[]>;
}

export const CAMINADES_SERVICE = new InjectionToken<ICaminadesService>('CAMINADES_SERVICE');
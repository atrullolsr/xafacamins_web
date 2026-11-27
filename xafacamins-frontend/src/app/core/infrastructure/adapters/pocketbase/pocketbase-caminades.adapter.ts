import { Injectable, inject, signal } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { ICaminadesService } from '../../../domain/ports/caminades-service.interface';
import { AUTH_SERVICE } from '../../../domain/ports/auth-service.interface';
import { Caminada } from '../../../domain/models/caminada.model';
import { User } from '../../../domain/models/user.model';
import { AssistenciaCaminada } from '../../../domain/models/assistencia-caminada.model';
import { POCKETBASE_CLIENT } from './pocketbase.client';
import { PB_COLLECTIONS } from '../../../config/pocketbase-collections.config';

@Injectable({ providedIn: 'root' })
export class PocketbaseCaminadesAdapter implements ICaminadesService {
  private pb = inject(POCKETBASE_CLIENT);
  private authService = inject(AUTH_SERVICE);

  caminades = signal<Caminada[]>([]);
  socis = signal<User[]>([]);
  carregant = signal<boolean>(false);

  /**
   * Executa la càrrega adaptada al rol de l'usuari connectat
   */
  async carregarCaminades(): Promise<void> {
    this.carregant.set(true);
    try {
      const llista = await this.getCaminades();
      this.caminades.set(llista);
    } catch (error) {
      console.error('Error en carregar caminades:', error);
    } finally {
      this.carregant.set(false);
    }
  }

  /**
   * Obté les caminades
   * - Admin: Obté totes les caminades de la col·lecció 'caminades'.
   * - Soci: Obté directament les caminades assistides fent un expand a 'caminada' (amb fallback per 'id_caminada').
   */
  async getCaminades(): Promise<Caminada[]> {
    const user = this.authService.currentUser();

    if (!user || user.rol === 'admin') {
      const records = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFullList<RecordModel>({
        sort: '-data',
        requestKey: null
      });
      return records.map(r => this.mapToCaminadaModel(r));
    }

    try {
      const registres = await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).getFullList<RecordModel>({
        filter: `id_soci = "${user.idUsuari}"`,
        expand: 'caminada',
        sort: '-created',
        requestKey: null
      });

      if (registres.length === 0) return [];

      // Carreguem caminades de referència per si algun registre no té 'expand.caminada'
      const totesCaminades = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFullList<RecordModel>({
        sort: '-data',
        requestKey: null
      });
      const caminadesMapejades = totesCaminades.map(r => this.mapToCaminadaModel(r));
      const perIdCaminada = new Map<string, Caminada>(
        caminadesMapejades.map(c => [String(c.idCaminada).trim(), c])
      );

      const resultat: Caminada[] = [];
      for (const reg of registres) {
        if (reg.expand?.['caminada']) {
          resultat.push(this.mapToCaminadaModel(reg.expand['caminada'] as RecordModel));
        } else {
          const codi = String(reg['id_caminada'] ?? '').trim();
          const trobada = perIdCaminada.get(codi);
          if (trobada) resultat.push(trobada);
        }
      }

      return resultat;
    } catch (error) {
      console.error('Error carregant caminades per al soci:', error);
      return [];
    }
  }

  async getCaminadaById(idCaminada: string): Promise<Caminada | null> {
    try {
      const record = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getOne(idCaminada);
      return this.mapToCaminadaModel(record);
    } catch (error) {
      console.error(`Error obtenint la caminada amb ID ${idCaminada}:`, error);
      return null;
    }
  }

  async getAssistentsByCaminadaId(idCaminada: string): Promise<string[]> {
    try {
      const records = await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).getFullList({
        filter: `id_caminada = "${idCaminada}"`,
        requestKey: null
      });
      return records.map(record => String(record['usuario'] ?? record['id_soci'] ?? ''));
    } catch (error) {
      console.error('Error en obtenir els assistents de la caminada:', error);
      return [];
    }
  }

  async getCaminadaByIdCaminada(idCaminada: string): Promise<Caminada | null> {
    try {
      const record = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFirstListItem(`id_caminada = "${idCaminada}"`);
      return this.mapToCaminadaModel(record);
    } catch (error) {
      console.error('Error obtenint caminada pel codi id_caminada:', error);
      return null;
    }
  }

  async eliminarCaminada(idCaminada: string): Promise<void> {
    try {
      const record = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFirstListItem(`id_caminada = "${idCaminada}"`);
      await this.pb.collection(PB_COLLECTIONS.CAMINADES).delete(record.id);
    } catch (error) {
      console.error('Error eliminant caminada:', error);
      throw error;
    }
  }

  /**
   * Desa (crea o actualitza) una caminada basant-se en l'existència de id_caminada
   */
  async guardarCaminada(targetId: string, caminadaData: Partial<Caminada>): Promise<Caminada> {
    try {
      const payload = this.mapToPB(caminadaData);
      let record: RecordModel;

      try {
        // 1. Busquem si ja existeix la caminada amb aquest id_caminada (ex: "20260001")
        const existent = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFirstListItem(`id_caminada="${targetId}"`);
        
        // Si existeix, l'actualitzem
        record = await this.pb.collection(PB_COLLECTIONS.CAMINADES).update(existent.id, payload);
      } catch (e) {
        // 2. Si no existeix, creem la nova caminada
        record = await this.pb.collection(PB_COLLECTIONS.CAMINADES).create(payload);
      }

      return this.mapToCaminadaModel(record);
    } catch (error) {
      console.error('Error guardant la caminada:', error);
      throw error;
    }
  }
  async toggleAssistencia(idCaminada: string, idSoci: string): Promise<void> {
    try {
      const idSociStr = String(idSoci).trim();
      const idCaminadaStr = String(idCaminada).trim();

      // Busquem els registres originals per obtenir els seus IDs alfanumèrics interns (.id)
      const socis = await this.pb.collection(PB_COLLECTIONS.USUARIS).getFullList({ filter: `id_soci = "${idSociStr}"` });
      const caminades = await this.pb.collection(PB_COLLECTIONS.CAMINADES).getFullList({ filter: `id_caminada = "${idCaminadaStr}"` });

      const existents = await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).getFullList({
        filter: `id_soci = "${idSociStr}" && id_caminada = "${idCaminadaStr}"`
      });

      if (existents.length > 0) {
        await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).delete(existents[0].id);
      } else {
        const payload: Record<string, unknown> = {
          id_soci: idSociStr,
          id_caminada: idCaminadaStr
        };

        // Assignem els IDs alfanumèrics interns si s'han trobat les entitats
        if (socis.length > 0) {
          payload['soci'] = socis[0].id;
        }
        if (caminades.length > 0) {
          payload['caminada'] = caminades[0].id;
        }

        await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).create(payload);
      }
    } catch (error) {
      console.error('Error en toggleAssistencia:', error);
      throw error;
    }
  }

  async getAssistenciesSoci(idSoci: string): Promise<string[]> {
    try {
      const records = await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).getFullList({
        filter: `id_soci = "${idSoci}"`
      });

      return records.map(record => String(record['id_caminada'] ?? ''));
    } catch (error) {
      console.error('Error obtenint assistències del soci:', error);
      return [];
    }
  }

  async actualitzarDadesReals(idCaminada: string, distanciaReal: number, tempsReal: number): Promise<void> {
    await this.guardarCaminada(idCaminada, {
      kmReals: distanciaReal,
      tempsReal: tempsReal
    });
  }

  async getAssistenciesCaminada(idCaminada: string): Promise<AssistenciaCaminada[]> {
    try {
      const records = await this.pb.collection(PB_COLLECTIONS.USUARIS_CAMINADES).getFullList<RecordModel>({
        filter: `id_caminada = "${idCaminada}"`,
        requestKey: null
      });

      return records.map((record): AssistenciaCaminada => ({
        id: record.id,
        idCaminada: String(record['caminadaId'] ?? record['id_caminada'] ?? ''),
        idUsuari: String(record['id_soci'] ?? ''),
        created: new Date(record['created'] ?? '')
      }));
    } catch (error) {
      console.error('Error en getAssistenciesCaminada:', error);
      return [];
    }
  }

  /**
   * Mapeja un objecte parcial de la caminada de TypeScript al format de PocketBase (snake_case)
   */
  private mapToPB(caminada: Partial<Caminada>): Record<string, unknown> {
    const payload: Record<string, unknown> = {};
  
    if (caminada.nomCaminada !== undefined) payload['nom_caminada'] = String(caminada.nomCaminada).trim();
  
    // 1. Data en format ISO pur sense mil·lisegons si és necessari
    if (caminada.data) {
      let dateObj: Date;
      const rawData = caminada.data as unknown;

      if (rawData instanceof Date) {
        dateObj = rawData;
      } else if (typeof rawData === 'string' && rawData.includes('/')) {
        const parts = rawData.split('/');
        dateObj = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      } else {
        dateObj = new Date(String(rawData));
      }

      if (!isNaN(dateObj.getTime())) {
        // toISOString() genera el formato estándar "YYYY-MM-DDTHH:mm:ss.sssZ" con 'T'
        payload['data'] = dateObj.toISOString();
      }
    }
  
    if (caminada.descripcio !== undefined) payload['descripcio'] = String(caminada.descripcio).trim();
    if (caminada.ubicacio !== undefined) payload['ubicacio'] = String(caminada.ubicacio).trim();
  
    // 2. Distància (Number)
    if (caminada.kmReals !== undefined && caminada.kmReals !== null) {
      const val = Number(caminada.kmReals);
      payload['km_reals'] = isNaN(val) ? 0 : val;
    }
  
    // 3. Durada en minuts (Number: "05:30" -> 330)
    if (caminada.tempsReal !== undefined && caminada.tempsReal !== null) {
      const tempsStr = String(caminada.tempsReal).trim();
      if (tempsStr.includes(':')) {
        const [hores, minuts] = tempsStr.split(':').map(Number);
        const total = (hores || 0) * 60 + (minuts || 0);
        payload['temps_real'] = isNaN(total) ? 0 : total;
      } else {
        const val = Number(tempsStr);
        payload['temps_real'] = isNaN(val) ? 0 : val;
      }
    }
  
    // 4. Dificultat: Si el camp a PB és Select s'espera String "2", si és Number s'espera 2
    if (caminada.dificultat !== undefined && caminada.dificultat !== null) {
      const match = String(caminada.dificultat).match(/[1-3]/);
      payload['dificultat'] = match ? match[0] : '2';
    }
  
    payload['activa'] = true;
  
    return payload;
  }

  /**
   * Mapeja un RecordModel de PocketBase al model de domini Caminada (camelCase)
   */
  private mapToCaminadaModel(record: RecordModel): Caminada {
    return {
      idCaminada: (record['id_caminada'] as string) || '',
      nomCaminada: (record['nom_caminada'] as string) || '',
      data: record?.['data'] ? new Date(String(record['data'])) : null,
      kmReals: record['km_reals'] !== undefined && record['km_reals'] !== null ? Number(record['km_reals']) : 0,
      tempsReal: record['temps_real'] !== undefined && record['temps_real'] !== null ? Number(record['temps_real']) : undefined,
      descripcio: (record['descripcio'] as string) || '',
      ubicacio: (record['ubicacio'] as string) || '',
      dificultat: record['dificultat'] !== undefined && record['dificultat'] !== null ? Number(record['dificultat']) as 1 | 2 | 3 : 1
    };
  }
}
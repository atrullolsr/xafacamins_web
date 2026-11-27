import { Injectable, inject, signal } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { ISocisService } from '../../../domain/ports/socis-service.interface';
import { User, SexeSoci } from '../../../domain/models/user.model';
import { POCKETBASE_CLIENT } from './pocketbase.client';
import { PB_COLLECTIONS } from '../../../config/pocketbase-collections.config';

@Injectable({ providedIn: 'root' })
export class PocketbaseUsuarisAdapter implements ISocisService {
  private pb = inject(POCKETBASE_CLIENT);

  public socis = signal<User[]>([]);
  public carregant = signal<boolean>(false);

  async carregarSocis(): Promise<void> {
    this.carregant.set(true);
    try {
      const records = await this.pb.collection(PB_COLLECTIONS.USUARIS).getFullList<RecordModel>({
        filter: 'rol = "soci"',
        sort: 'id_soci',
        requestKey: null
      });

      this.socis.set(records.map(r => this.mapToUsuarisModel(r)));
    } catch (error) {
      console.error('Error carregant socis:', error);
    } finally {
      this.carregant.set(false);
    }
  }

  async guardarSoci(targetId: number | string, sociData: Partial<User>): Promise<User> {
    try {
      const targetStr = String(targetId ?? '').trim();
      let existent: RecordModel | null = null;

      if (targetStr !== '') {
        const resultats = await this.pb.collection(PB_COLLECTIONS.USUARIS).getFullList<RecordModel>({
          filter: `id_soci = "${targetStr}" || id_soci = ${Number(targetStr) || -1}`,
          requestKey: null
        });
        existent = resultats[0] ?? null;
      }

      let record: RecordModel;
      if (existent) {
        const payload = this.mapToPB(sociData, false);
        record = await this.pb.collection(PB_COLLECTIONS.USUARIS).update(existent.id, payload);
      } else {
        const payload = this.mapToPB(sociData, true);
        record = await this.pb.collection(PB_COLLECTIONS.USUARIS).create(payload);
      }

      await this.carregarSocis();
      return this.mapToUsuarisModel(record);
    } catch (error) {
      console.error('Error guardant el soci:', error);
      throw error;
    }
  }

  async eliminarSoci(targetId: number | string): Promise<void> {
    try {
      const targetStr = String(targetId ?? '').trim();

      const existents = await this.pb.collection(PB_COLLECTIONS.USUARIS).getFullList({
        filter: `id_soci = "${targetStr}" || id_soci = ${Number(targetStr) || -1}`,
        requestKey: null
      });

      if (existents.length === 0) return;

      await this.pb.collection(PB_COLLECTIONS.USUARIS).delete(existents[0].id);
      await this.carregarSocis();
    } catch (error) {
      console.error('Error eliminant soci:', error);
      throw error;
    }
  }

  private normalitzarSexe(sexe?: unknown): SexeSoci {
    const val = String(sexe ?? '').trim().toUpperCase();
    if (val === 'H' || val === 'D' || val === 'NB') return val;
    return '';
  }

  private formatDataPB(data?: Date | string | null): string | null {
    if (!data) return null;
    const d = data instanceof Date ? data : new Date(data);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  }

  private mapToPB(soci: Partial<User>, esCreacio: boolean): Record<string, unknown> {
    const payload: Record<string, unknown> = {};

    if (soci.idUsuari !== undefined && soci.idUsuari !== null && String(soci.idUsuari).trim() !== '') {
      payload['id_soci'] = Number(soci.idUsuari) || String(soci.idUsuari).trim();
    }

    if (soci.nom !== undefined) payload['nom'] = String(soci.nom ?? '').trim();
    if (soci.cognoms !== undefined) payload['cognoms'] = String(soci.cognoms ?? '').trim();
    if (soci.dni !== undefined) payload['dni'] = String(soci.dni ?? '').trim().toUpperCase();
    if (soci.sexe !== undefined) payload['sexe'] = this.normalitzarSexe(soci.sexe);
    if (soci.poblacio !== undefined) payload['poblacio'] = String(soci.poblacio ?? '').trim();
    if (soci.provincia !== undefined) payload['provincia'] = String(soci.provincia ?? '').trim();
    if (soci.motiuBaixa !== undefined) payload['motiu_baixa'] = String(soci.motiuBaixa ?? '').trim();

    payload['rol'] = soci.rol || 'soci';

    if (soci.dataNaixement !== undefined) {
      payload['data_naixement'] = this.formatDataPB(soci.dataNaixement);
    }
    if (soci.dataAlta !== undefined) {
      payload['data_alta'] = this.formatDataPB(soci.dataAlta);
    }
    if (soci.dataBaixa !== undefined) {
      payload['data_baixa'] = this.formatDataPB(soci.dataBaixa);
    }

    const emailNet = String(soci.email ?? '').trim();
    const idSociStr =
      soci.idUsuari !== undefined && soci.idUsuari !== null && String(soci.idUsuari).trim() !== ''
        ? String(soci.idUsuari).trim()
        : '';

    if (esCreacio) {
      const idFinal = idSociStr || String(Date.now());
      payload['username'] = idFinal;

      if (emailNet !== '' && emailNet !== '-' && emailNet.includes('@')) {
        payload['email'] = emailNet;
      } else {
        payload['email'] = `soci${idFinal}@xafacamins.local`;
      }

      payload['password'] = 'Xafacamins123*';
      payload['passwordConfirm'] = 'Xafacamins123*';
    } else if (emailNet !== '' && emailNet.includes('@')) {
      payload['email'] = emailNet;
    }

    return payload;
  }

  private mapToUsuarisModel(record: RecordModel): User {
    return {
      idUsuari: Number(record['id_soci']) || 0,
      nom: (record['nom'] as string) || '',
      cognoms: (record['cognoms'] as string) || '',
      email: (record['email'] as string) || '',
      rol: record['rol'] === 'admin' ? 'admin' : 'soci',
      dni: (record['dni'] as string) || '',
      sexe: this.normalitzarSexe(record['sexe']),
      poblacio: (record['poblacio'] as string) || '',
      provincia: (record['provincia'] as string) || '',
      dataNaixement: record['data_naixement'] ? new Date(String(record['data_naixement'])) : null,
      dataAlta: record['data_alta'] ? new Date(String(record['data_alta'])) : null,
      dataBaixa: record['data_baixa'] ? new Date(String(record['data_baixa'])) : null,
      motiuBaixa: (record['motiu_baixa'] as string) || '',
    };
  }
}
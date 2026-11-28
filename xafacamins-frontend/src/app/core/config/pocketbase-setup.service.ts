import { Injectable } from '@angular/core';
import PocketBase, { CollectionModel } from 'pocketbase';
import { PB_COLLECTIONS } from '../config/pocketbase-collections.config';
import pocketbaseSchema from '../config/pocketbase-schema.json';

export interface InitialSetupInput {
  superuserEmail: string;
  superuserPassword: string;
  adminUsername: string;
  adminEmail: string;
  adminPassword: string;
  nom: string;
  cognoms: string;
}

@Injectable({ providedIn: 'root' })
export class PocketbaseSetupService {
  private pb = new PocketBase(window.location.origin);

  /** Comprova si la col·lecció 'usuaris' ja existeix a PocketBase */
  async isDatabaseInitialized(): Promise<boolean> {
    try {
      await this.pb.collection(PB_COLLECTIONS.USUARIS).getList(1, 1, { requestKey: null });
      return true;
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 404) {
        return false;
      }
      throw error;
    }
  }

  /** Importa l'esquema de totes les col·leccions i crea l'usuari administrador inicial */
  async initializeSystem(data: InitialSetupInput): Promise<void> {
    // 1. Autenticació temporal com a superusuari de PocketBase (_superusers)
    await this.pb
      .collection('_superusers')
      .authWithPassword(data.superuserEmail.trim(), data.superuserPassword);

    try {
      // 2. Importar les col·leccions i columnes (usuaris, caminades, usuaris_caminades)
      await this.pb.collections.import(
        pocketbaseSchema as unknown as CollectionModel[],
        false
      );

      // 3. Crear l'usuari administrador a la col·lecció 'usuaris'
      const avui = new Date().toISOString().split('T')[0];

      await this.pb.collection(PB_COLLECTIONS.USUARIS).create({
        id_soci: Number(data.adminUsername) || 0,
        username: data.adminUsername.trim(),
        email: data.adminEmail.trim(),
        emailVisibility: true,
        password: data.adminPassword,
        passwordConfirm: data.adminPassword,
        nom: data.nom.trim(),
        cognoms: data.cognoms.trim(),
        rol: 'admin',
        data_alta: avui
      });
    } finally {
      // 4. Netegem la sessió de superusuari de PocketBase per seguretat
      this.pb.authStore.clear();
    }
  }
}
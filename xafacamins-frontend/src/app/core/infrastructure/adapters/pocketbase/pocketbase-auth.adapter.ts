import { Injectable, inject, signal, computed } from '@angular/core';
import { RecordModel } from 'pocketbase';
import { IAuthService, Credentials } from '../../../domain/ports/auth-service.interface';
import { User } from '../../../domain/models/user.model';
import { POCKETBASE_CLIENT } from './pocketbase.client';
import { PB_COLLECTIONS } from '../../../config/pocketbase-collections.config';

@Injectable({ providedIn: 'root' })
export class PocketbaseAuthAdapter implements IAuthService {
  private pb = inject(POCKETBASE_CLIENT);

  // Correu del superusuari creat a PocketBase (_superusers)
  private readonly SUPERUSER_EMAIL = 'admin@xafacamins.local';

  currentUser = signal<User | null>(null);

  isAuthenticated = computed(() => !!this.currentUser() && this.pb.authStore.isValid);
  isAdmin = computed(() => this.currentUser()?.rol === 'admin');

  constructor() {
    const store = this.pb.authStore as unknown as { record?: RecordModel; model?: RecordModel };
    const recordInicial = (this.pb.authStore.record || store.record || store.model) as RecordModel | null;

    if (this.pb.authStore.isValid && recordInicial) {
      this.currentUser.set(this.mapToAuthModel(recordInicial));
    }

    this.pb.authStore.onChange((token, model) => {
      const recordActivo =
        (model as RecordModel | null) ||
        (this.pb.authStore.record as RecordModel | null) ||
        store.record ||
        store.model;
      this.currentUser.set(token && recordActivo ? this.mapToAuthModel(recordActivo) : null);
    });
  }

  async login(credentials: Credentials): Promise<User> {
    const rawIdentifier =
      (credentials as unknown as Record<string, unknown>)['user'] ??
      (credentials as unknown as Record<string, unknown>)['username'] ??
      (credentials as unknown as Record<string, unknown>)['usuari'] ??
      credentials.isUsuari;

    const username = String(rawIdentifier ?? '').trim();

    if (!username) {
      throw new Error("Cal indicar un nom d'usuari (username).");
    }

    const isAbortErr = (err: unknown): boolean => {
      const e = err as { isAbort?: boolean; name?: string; originalError?: { name?: string }; message?: string };
      return Boolean(
        e?.isAbort ||
        e?.name === 'AbortError' ||
        e?.originalError?.name === 'AbortError' ||
        e?.message?.toLowerCase().includes('aborted')
      );
    };

    // 1. Si intenta entrar com a 'admin' o amb el correu del superusuari, autentiquem contra _superusers
    const normalizedUser = username.toLowerCase();
    if (normalizedUser === 'admin' || normalizedUser === this.SUPERUSER_EMAIL.toLowerCase()) {
      try {
        const authData = await this.pb
          .collection('_superusers')
          .authWithPassword(this.SUPERUSER_EMAIL, credentials.pass, { requestKey: null });

        const adminDomain = this.mapToAuthModel(authData.record);
        this.currentUser.set(adminDomain);
        return adminDomain;
      } catch (error) {
        if (isAbortErr(error)) {
          throw error;
        }
        // Si falla (p. ex. encara existís com a usuari normal), continuem amb el flux habitual
      }
    }

    // 2. Flux normal per als socis de la col·lecció 'usuaris'
    const candidateIdentities = /^\d+$/.test(username)
      ? Array.from(new Set([
          username,
          username.padStart(2, '0'),
          username.padStart(3, '0'),
          username.padStart(4, '0'),
        ]))
      : [username];

    let lastError: unknown;

    for (const identity of candidateIdentities) {
      try {
        const authData = await this.pb
          .collection(PB_COLLECTIONS.USUARIS)
          .authWithPassword(identity, credentials.pass, { requestKey: null });

        const userDomain = this.mapToAuthModel(authData.record);
        this.currentUser.set(userDomain);

        return userDomain;
      } catch (error) {
        if (isAbortErr(error)) {
          throw error;
        }
        lastError = error;
      }
    }
    throw lastError;
  }

  async logout(): Promise<void> {
    this.pb.authStore.clear();
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return this.pb.authStore.token || null;
  }

  async existeixUsername(username: string, excludeIdUsuari?: string): Promise<boolean> {
    const net = username.trim();
    if (!net) return false;

    try {
      const excludeStr = String(excludeIdUsuari ?? '').trim();
      const filtre = excludeStr
        ? `username = "${net}" && id_soci != "${excludeStr}"`
        : `username = "${net}"`;

      await this.pb.collection(PB_COLLECTIONS.USUARIS).getFirstListItem(filtre, {
        requestKey: null
      });

      return true;
    } catch (error: any) {
      // PocketBase retorna 404 quan no troba cap registre coincident
      if (error?.status === 404) {
        return false;
      }
      throw error;
    }
  }

  async canviarUsername(nouUsername: string, targetId?: string): Promise<void> {
    const net = nouUsername.trim();
    const actualUser = this.currentUser();
    const idBusca = String(targetId ?? actualUser?.idUsuari ?? '').trim();

    if (!idBusca) {
      throw new Error("No s'ha pogut determinar l'usuari a actualitzar.");
    }

    // Busquem el record.id intern de PocketBase a partir de id_soci o id
    const registres = await this.pb.collection(PB_COLLECTIONS.USUARIS).getFullList({
      filter: `id_soci = "${idBusca}" || id_soci = ${Number(idBusca) || -1} || id = "${idBusca}"`,
      requestKey: null
    });

    const record = registres[0];
    if (!record) {
      throw new Error("No s'ha trobat el registre de l'usuari a PocketBase.");
    }

    const actualitzat = await this.pb
      .collection(PB_COLLECTIONS.USUARIS)
      .update(record.id, { username: net });

    // Si l'usuari ha canviat el seu propi username, refresquem currentUser si tens senyal
    if (actualUser && String(actualUser.idUsuari) === String(record['id_soci'] ?? idBusca)) {
      this.currentUser.set({
        ...actualUser,
        username: (actualitzat['username'] as string) || net
      });
    }
  }

  async canviarPassword(novaPassword: string, passwordActual?: string, targetUserId?: string): Promise<void> {
    const current = this.currentUser();
    if (!current) throw new Error('Usuari no autenticat');

    const userIsAdmin = this.isAdmin();
    const idUsuariObjectiu = userIsAdmin && targetUserId ? targetUserId : current.idUsuari;

    if (!idUsuariObjectiu) {
      throw new Error("No s'ha trobat cap identificador d'usuari per actualitzar la contrasenya.");
    }

    let recordIdToUpdate: string;

    try {
      const sociRecord = await this.pb
        .collection(PB_COLLECTIONS.USUARIS)
        .getFirstListItem(`id_soci="${idUsuariObjectiu}"`);

      recordIdToUpdate = sociRecord.id;
    } catch (error) {
      throw new Error(`No s'ha trobat cap usuari amb l'idUsuari: ${idUsuariObjectiu}`);
    }

    const payload: Record<string, string> = {
      password: novaPassword,
      passwordConfirm: novaPassword,
    };

    if (!userIsAdmin) {
      if (!passwordActual) {
        throw new Error("S'ha d'especificar la contrasenya actual.");
      }
      payload['oldPassword'] = passwordActual;
    }

    await this.pb.collection(PB_COLLECTIONS.USUARIS).update(recordIdToUpdate, payload);
  }

  private mapToAuthModel(record: RecordModel | Record<string, unknown>): User {
    const isSuperuser =
      record?.['collectionName'] === '_superusers' ||
      String(record?.['email'] ?? '').toLowerCase() === this.SUPERUSER_EMAIL.toLowerCase();

    if (isSuperuser) {
      return {
        email: String(record?.['email'] ?? this.SUPERUSER_EMAIL),
        nom: 'Administrador',
        cognoms: '',
        idUsuari: 0,
        dataNaixement: null,
        rol: 'admin',
      };
    }

    const rawRol = String(record?.['rol'] ?? 'soci');

    return {
      email: String(record?.['email'] ?? ''),
      username: String(record?.['username'] ?? ''),
      nom: String(record?.['nom'] ?? ''),
      cognoms: String(record?.['cognoms'] ?? ''),
      idUsuari: Number(record?.['id_soci'] ?? 0),
      dataNaixement: record?.['data_naixement'] ? new Date(String(record['data_naixement'])) : null,
      rol: rawRol === 'admin' ? 'admin' : 'soci',
    };
  }
}
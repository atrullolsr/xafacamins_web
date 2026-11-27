import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth.interceptor';

// Importacions per a la injecció de dependències desacoblada
import { AUTH_SERVICE } from './core/domain/ports/auth-service.interface';
import { PocketbaseAuthAdapter } from './core/infrastructure/adapters/pocketbase/pocketbase-auth.adapter';
import { SOCIS_SERVICE } from './core/domain/ports/socis-service.interface';
import { PocketbaseUsuarisAdapter } from './core/infrastructure/adapters/pocketbase/pocketbase-usuaris.adapter';
import { CAMINADES_SERVICE } from './core/domain/ports/caminades-service.interface';
import { PocketbaseCaminadesAdapter } from './core/infrastructure/adapters/pocketbase/pocketbase-caminades.adapter';

import { EXCEL_EXPORTER_PORT } from './core/domain/ports/excel-exporter.port';
import { ExcelJsAdapter } from './core/infrastructure/adapters/excel/excel-js.adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),

    // Vincle del token d'autenticació amb l'adaptador concret
    { provide: AUTH_SERVICE, useClass: PocketbaseAuthAdapter },
    { provide: SOCIS_SERVICE, useClass: PocketbaseUsuarisAdapter },
    { provide: CAMINADES_SERVICE, useClass: PocketbaseCaminadesAdapter },

    { provide: EXCEL_EXPORTER_PORT, useClass: ExcelJsAdapter }
  ]
};
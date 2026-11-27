import { Routes } from '@angular/router';
import { LoginComponent as Login } from './pages/login/login.component';
import { AreaPersonalComponent as AreaPersonal } from './pages/area-personal/area-personal.component';
import { CaminadesComponent as Caminades } from './pages/caminades/caminades.component';
import { GestioCaminadaComponent as GestioCaminada} from './pages/gestio-caminada/gestio-caminada.component';
import { GestioSocisComponent as GestioSocis} from './pages/gestio-socis/gestio-socis.component';
import { EstadistiquesComponent as Estadistiques} from './pages/estadistiques/estadistiques.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'area-personal', component: AreaPersonal, canActivate: [authGuard] },
  { path: 'caminades', component: Caminades, canActivate: [authGuard] },
  { path: 'gestio-caminada', component: GestioCaminada, canActivate: [authGuard] , data: { role: 'admin' }},
  { path: 'gestio-socis', component: GestioSocis, canActivate: [authGuard] , data: { role: 'admin' }},
  { path: 'estadistiques', component: Estadistiques, canActivate: [authGuard], data: { role: 'admin' } },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];

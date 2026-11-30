import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';
import { CAMINADES_SERVICE } from '../../core/domain/ports/caminades-service.interface';
import { GenerarInformeUseCase } from '../../core/application/use-cases/generar-informe.use-case';
import { FiltreInforme } from '../../core/domain/models';
import { Caminada } from '../../core/domain/models/caminada.model';
import { User } from '../../core/domain/models/user.model';
import { TimeUtils } from '../../utils/time.utils';
import { ModalUtils } from '../../utils/modal.utils';
import { CaminadaUtils } from '../../utils/caminada.utils';
import { SelectCustomComponent } from '../../components/select-custom/select-custom.component';
import { ButtonCustomComponent } from '../../components/button-custom/button-custom.component';
import { FormModalCanviUsernameComponent } from '../../components/form-modal-canvi-username/form-modal-canvi-username.component';
import { FormModalCanviContrasenyaComponent } from '../../components/form-modal-canvi-contrasenya/form-modal-canvi-contrasenya.component';

@Component({
  selector: 'app-area-personal',
  standalone: true,
  imports: [CommonModule, FormsModule, FormModalCanviUsernameComponent, FormModalCanviContrasenyaComponent, SelectCustomComponent, ButtonCustomComponent],
  templateUrl: './area-personal.component.html',
  styleUrl: './area-personal.component.scss'
})
export class AreaPersonalComponent implements OnInit {
  readonly TimeUtils = TimeUtils;

  private authService = inject(AUTH_SERVICE);
  private caminadesService = inject(CAMINADES_SERVICE);
  private generarInformeUseCase = inject(GenerarInformeUseCase);

  // Usuari actual i rol
  public currentUser = computed(() => this.authService.currentUser());
  public isAdmin = computed(() => this.currentUser()?.rol === 'admin');

  // Filtres i dades
  public anySeleccionat = signal<number | null>(null);
  public assistenciesSoci = signal<string[]>([]);
  public exportantExcel = signal<boolean>(false);

  

  constructor() {
    effect(async () => {
      const user = this.currentUser();
      const isAdm = this.isAdmin();

      if (user && !isAdm) {
        try {
          const idsCaminades = await this.caminadesService.getAssistenciesSoci(user.idUsuari);
          this.assistenciesSoci.set(idsCaminades);
        } catch (error) {
          console.error('Error carregant assistències del soci:', error);
        }
      }
    });
  }

  

  async ngOnInit(): Promise<void> {
    await this.caminadesService.carregarCaminades();
  }

  public opcionsAnysSelect = computed(() =>
    CaminadaUtils.generarOpcionsAnysSelect(this.caminadesService.caminades(), {
      assistenciesSociIds: this.assistenciesSoci(),
      isAdmin: this.isAdmin(),
      incloureOpcioTots: true
    })
  );

  seleccionarAny(anyVal: string | number | null): void {
    if (anyVal === null || anyVal === undefined || anyVal === '' || anyVal === 'TOTS') {
      this.anySeleccionat.set(null);
    } else {
      this.anySeleccionat.set(Number(anyVal));
    }
  }

  public caminadesFiltrades = computed<Caminada[]>(() => {
    const totes = this.caminadesService.caminades();
    const isUserAdmin = this.isAdmin();
    const filtre = this.anySeleccionat();
    const assistencies = this.assistenciesSoci();
    const ara = Date.now();

    return totes.filter(cam => {
      if (!cam.data) return false;

      const d = typeof cam.data === 'string' ? new Date(cam.data) : cam.data;
      const tempsCam = d.getTime();

      if (isNaN(tempsCam) || tempsCam > ara) return false;
      if (filtre && filtre.toString().toLowerCase() !== 'tots' && d.getFullYear() !== Number(filtre)) return false;

      return isUserAdmin || assistencies.includes(cam.idCaminada) || assistencies.includes(cam.idCaminada);
    });
  });

  public modalUsername = new ModalUtils<User>(() => {
    alert('Username canviat correctament!');
  });
  public modalContrasenya = new ModalUtils<User>(() => {
    alert('Contrasenya canviada correctament!');
  });

  public caminadesCompletades = computed(() => this.caminadesFiltrades().length);

  public kmTotals = computed(() => {
    return this.caminadesFiltrades().reduce((acc, cam) => {
      const km = cam.kmReals ?? 0;
      return acc + km;
    }, 0);
  });

  public horesTotals = computed(() => {
    return this.caminadesFiltrades().reduce((acc, cam) => {
      const minuts = cam.tempsReal ?? 0;
      return acc + minuts;
    }, 0);
  });

  async descarregarExcel(): Promise<void> {
    const user = this.currentUser();
    if (!user || this.exportantExcel()) return;

    const idUsuari = user.idUsuari;
    if (!idUsuari) return;

    this.exportantExcel.set(true);
    try {
      const anySel = this.anySeleccionat();

      const filtre: FiltreInforme = {
        tipusInforme: 'detall-individual',
        idUsuari: String(idUsuari),
        ...(anySel !== null ? { any: anySel } : {})
      };

      await this.generarInformeUseCase.exportar(filtre);
    } catch (error) {
      console.error("Error exportant l'informe Excel des d'àrea personal:", error);
    } finally {
      this.exportantExcel.set(false);
    }
  }
}
import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';
import { CAMINADES_SERVICE } from '../../core/domain/ports/caminades-service.interface';
import { Caminada } from '../../core/domain/models/caminada.model';
import { TimeUtils } from '../../utils/time.utils';
import { CaminadaUtils } from '../../utils/caminada.utils';
import { FormModalCaminadaComponent } from '../../components/form-modal-caminada/form-modal-caminada.component';
import { SelectCustomComponent } from '../../components/select-custom/select-custom.component';
import { ButtonCustomComponent } from '../../components/button-custom/button-custom.component';
import { ModalUtils } from '../../utils/modal.utils';

@Component({
  selector: 'app-caminades',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, FormModalCaminadaComponent, SelectCustomComponent, ButtonCustomComponent],
  templateUrl: './caminades.component.html',
  styleUrl: './caminades.component.scss'
})
export class CaminadesComponent implements OnInit {
  readonly TimeUtils = TimeUtils;
  readonly CaminadaUtils = CaminadaUtils;

  private authService = inject(AUTH_SERVICE);
  private caminadesService = inject(CAMINADES_SERVICE);

  // Rol d'administrador protegit contra 'undefined' i 'null'
  public isAdmin = computed(() => {
    const user = this.authService.currentUser();
    return user?.rol?.toLowerCase() === 'admin';
  });

  // Filtres
  public anySeleccionat = signal<number | null>(null);
  public mostrarDesplegableAny = signal<boolean>(false);
  public textCercaAny = signal<string>('');
  public textCerca = signal<string>('');
  public assistenciesSoci = signal<string[]>([]); // Array d'IDs o codis de caminades realitzades

  // Anys únics disponibles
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

  // Llista de caminades ordenada per data descendent amb protecció d'array buit
  public caminadesRealitzades = computed(() => {
    const llista = [...(this.caminadesService.caminades() ?? [])];
    return llista.sort((a, b) => {
      const dataA = a?.data ? new Date(a.data).getTime() : 0;
      const dataB = b?.data ? new Date(b.data).getTime() : 0;
      return dataB - dataA;
    });
  });

  private normalitzarClau(valor: unknown): string {
    return String(valor ?? '').replace(/^#/, '').trim().toLowerCase();
  }

  private sociHaFetCaminada(cam: Caminada, clausAssistides: Set<string>): boolean {
    if (clausAssistides.size === 0) return false;

    const candidates = [
      cam?.idCaminada,
      (cam as any)?.codiCaminada,
      (cam as any)?.codi,
    ];

    return candidates.some(val => {
      const clau = this.normalitzarClau(val);
      return clau.length > 0 && clausAssistides.has(clau);
    });
  }

  // Filtratge dinàmic de les caminades
  public caminadesFiltrades = computed(() => {
    const llista = this.caminadesRealitzades();
    const anyFiltre = this.anySeleccionat();
    const cerca = this.textCerca().toLowerCase().trim();
    const esAdmin = this.isAdmin();

    const clausAssistides = new Set(
      (this.assistenciesSoci() ?? [])
        .map(id => this.normalitzarClau(id))
        .filter(Boolean)
    );

    return llista.filter(cam => {
      // Si és soci normal, només mostrem les caminades on ha assistit
      if (!esAdmin && !this.sociHaFetCaminada(cam, clausAssistides)) {
        return false;
      }

      if (anyFiltre !== null && cam?.data) {
        const anyCaminada = new Date(cam.data).getFullYear();
        if (anyCaminada !== anyFiltre) return false;
      }

      if (cerca) {
        const nom = (cam?.nomCaminada || '').toLowerCase();
        const ubicacio = (cam?.ubicacio || '').toLowerCase();
        const dataFormatted = cam?.data ? new Date(cam.data).toLocaleDateString('ca-ES') : '';

        const coincideix = nom.includes(cerca) || ubicacio.includes(cerca) || dataFormatted.includes(cerca);
        if (!coincideix) return false;
      }

      return true;
    });
  });

  async ngOnInit(): Promise<void> {
    await this.carregarHistorialCaminades();
  }

  async carregarHistorialCaminades(): Promise<void> {
    // 1. Carreguem les caminades generals
    await this.caminadesService.carregarCaminades();

    // 2. Si no és admin, carreguem les assistències del soci
    let user = this.authService.currentUser();
    if (!this.isAdmin()) {
      if (user?.idUsuari) {
        try {
          const idsAssistencies = await this.caminadesService.getAssistenciesSoci(user.idUsuari);
          this.assistenciesSoci.set(Array.isArray(idsAssistencies) ? idsAssistencies : []);
        } catch (error) {
          console.error('Error carregant assistències del soci:', error);
          this.assistenciesSoci.set([]);
        }
      } else {
        this.assistenciesSoci.set([]);
      }
    } else {
      this.assistenciesSoci.set([]);
    }

    // Mantenim 'anySeleccionat' a null per defecte perquè es mostri tot l'historial disponible
    this.anySeleccionat.set(null);
  }

  onInputCerca(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.textCerca.set(input.value);
  }

  getDificultatText(dificultat?: number | string): string {
    const dif = Number(dificultat);
    switch (dif) {
      case 1: return 'Fàcil';
      case 2: return 'Moderada';
      case 3: return 'Exigent';
      default: return 'Normal';
    }
  }

  async eliminarCaminada(cam: Caminada, event?: Event): Promise<void> {
    if (event) event.stopPropagation();

    if (!this.isAdmin()) {
      alert('Només els administradors poden realitzar aquesta acció.');
      return;
    }

    const nomCaminada = cam?.nomCaminada || 'aquesta caminada';
    if (confirm(`Estàs segur que vols eliminar "${nomCaminada}"?`)) {
      try {
        await this.caminadesService.eliminarCaminada(cam.idCaminada);
      } catch (error) {
        console.error('Error en eliminar caminada:', error);
        alert('Error en eliminar la caminada.');
      }
    }
  }

  public modalCaminada = new ModalUtils<Caminada>(async () => {
    await this.carregarHistorialCaminades();
  });
}
import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectCustomComponent } from '../../components/select-custom/select-custom.component';
import { CAMINADES_SERVICE } from '../../core/domain/ports/caminades-service.interface';
import { SOCIS_SERVICE } from '../../core/domain/ports/socis-service.interface';
import { GenerarInformeUseCase, TipusInforme } from '../../core/application/use-cases/generar-informe.use-case';
import { InformeCalculat } from '../../core/domain/models/informe-calculat.model';
import { FiltreInforme } from '../../core/domain/models';
import { User } from '../../core/domain/models/user.model';

export interface OpcioEstadistica {
  value: string;
  label: string;
  disabled?: boolean;
  requereixAny?: boolean;
  requereixSoci?: boolean;
}

function parseDataSegura(valor?: Date | string | null): Date | null {
  if (!valor) return null;
  const d = valor instanceof Date ? valor : new Date(valor);
  return isNaN(d.getTime()) ? null : d;
}

function esSociActiuEnAny(soci: User, any: number): boolean {
  const alta = parseDataSegura(soci.dataAlta);
  const baixa = parseDataSegura(soci.dataBaixa);

  if (alta && alta.getFullYear() > any) {
    return false;
  }

  // Inclou baixes ocorregudes durant el mateix any consultat
  if (baixa && baixa.getFullYear() < any) {
    return false;
  }

  return true;
}

@Component({
  selector: 'app-estadistiques',
  standalone: true,
  imports: [CommonModule, SelectCustomComponent],
  templateUrl: './estadistiques.component.html',
  styleUrls: ['./estadistiques.component.scss']
})
export class EstadistiquesComponent implements OnInit {
  private caminadesService = inject(CAMINADES_SERVICE);
  private socisService = inject(SOCIS_SERVICE);
  private generarInformeUseCase = inject(GenerarInformeUseCase);

  private caminadesRaw: any[] = [];
  private socisRaw = signal<User[]>([]);
  private peticioActualId = 0;

  opcionsEstadistiquesSelect = signal<OpcioEstadistica[]>([
    { value: 'grp-resums', label: '📊 [Resums generals]', disabled: true },
    //{ value: 'resum-anys', label: 'Resum caminades per anys (2020–actualitat)', requereixAny: false, requereixSoci: false },
    { value: 'detall-caminador-mes', label: 'Detall caminades fetes per caminador i mes', requereixAny: true, requereixSoci: false },
    { value: 'mitjana-edat', label: 'Mitjana edat dels caminadors', requereixAny: false, requereixSoci: false },

    { value: 'grp-individuals', label: '👤 [Individual i socis]', disabled: true },
    { value: 'detall-individual', label: 'Detall particular per caminador', requereixAny: true, requereixSoci: true }
  ]); 

  opcionsAnysSelect = signal<{ value: string; label: string }[]>([]);

  estadisticaSeleccionadaId = signal<string | null>(null);
  anySeleccionat = signal<string | null>(null);
  sociSeleccionat = signal<string | null>(null);

  generant = signal<boolean>(false);
  carregantInforme = signal<boolean>(false);
  informeActual = signal<InformeCalculat | null>(null);
  errorMissatge = signal<string | null>(null);

  async ngOnInit() {
    await this.carregarDadesDeBaseDeDades();
  }

  async carregarDadesDeBaseDeDades() {
    this.errorMissatge.set(null);
    try {
      const [caminadesRes] = await Promise.all([
        this.caminadesService.getCaminades(),
        this.socisService.carregarSocis()
      ]);

      this.caminadesRaw = Array.isArray(caminadesRes) ? caminadesRes : [];

      const anyActual = new Date().getFullYear();
      let anyMinim = anyActual;

      if (this.caminadesRaw.length > 0) {
        const anysValids = this.caminadesRaw
          .map(c => (c.data ? new Date(c.data).getFullYear() : NaN))
          .filter(any => !isNaN(any));

        if (anysValids.length > 0) {
          anyMinim = Math.min(...anysValids);
        }
      }

      const anys = [];
      for (let any = anyActual; any >= anyMinim; any--) {
        anys.push({ value: any.toString(), label: any.toString() });
      }
      this.opcionsAnysSelect.set(anys);

      const usuarisRes = this.socisService.socis();
      this.socisRaw.set(Array.isArray(usuarisRes) ? usuarisRes : []);
    } catch (error) {
      console.error('Error carregant dades inicials:', error);
      this.errorMissatge.set('No s\'han pogut carregar les dades inicials de la base de dades.');
    }
  }

  opcionsSocisSelect = computed<{ value: string; label: string }[]>(() => {
    const anyReferencia = this.anySeleccionat()
      ? Number(this.anySeleccionat())
      : new Date().getFullYear();

    return this.socisRaw()
      .filter(u => u.rol === 'soci')
      .filter(soci => esSociActiuEnAny(soci, anyReferencia))
      .map(soci => ({
        value: String(soci.idUsuari),
        label: `#${soci.idUsuari ?? '0'} - ${soci.nom} ${soci.cognoms || ''}`.trim()
      }));
  });

  modelActual = computed(() => {
    const id = this.estadisticaSeleccionadaId();
    return this.opcionsEstadistiquesSelect().find(m => m.value === id && !m.disabled);
  });

  requereixAny = computed(() => this.modelActual()?.requereixAny ?? false);
  requereixSoci = computed(() => this.modelActual()?.requereixSoci ?? false);

  potGenerar = computed(() => {
    if (!this.modelActual()) return false;
    if (this.requereixAny() && !this.anySeleccionat()) return false;
    if (this.requereixSoci() && !this.sociSeleccionat()) return false;
    return !this.generant();
  });

  async seleccionarEstadistica(id: string) {
    const opcio = this.opcionsEstadistiquesSelect().find(m => m.value === id && !m.disabled);
    this.errorMissatge.set(null);

    if (!opcio) {
      this.estadisticaSeleccionadaId.set(null);
      this.informeActual.set(null);
      return;
    }

    if (!opcio.requereixAny) this.anySeleccionat.set(null);
    if (!opcio.requereixSoci) this.sociSeleccionat.set(null);
    this.estadisticaSeleccionadaId.set(id);

    await this.actualitzarPrevisualitzacio();
  }

  async seleccionarAny(any: string) {
    this.errorMissatge.set(null);
    this.anySeleccionat.set(any);

    if (this.sociSeleccionat()) {
      const existeixEnAny = this.opcionsSocisSelect().some(op => op.value === this.sociSeleccionat());
      if (!existeixEnAny) {
        this.sociSeleccionat.set(null);
      }
    }

    await this.actualitzarPrevisualitzacio();
  }

  async seleccionarSoci(soci: string) {
    this.errorMissatge.set(null);
    this.sociSeleccionat.set(soci);
    await this.actualitzarPrevisualitzacio();
  }

  private obtenirFiltreActual(): FiltreInforme | null {
    const model = this.modelActual();
    if (!model) return null;
    if (this.requereixAny() && !this.anySeleccionat()) return null;
    if (this.requereixSoci() && !this.sociSeleccionat()) return null;

    return {
      tipusInforme: model.value as TipusInforme,
      any: this.anySeleccionat() ? Number(this.anySeleccionat()) : undefined,
      idUsuari: this.sociSeleccionat() || undefined
    } as FiltreInforme;
  }

  private async actualitzarPrevisualitzacio(): Promise<void> {
    const filtre = this.obtenirFiltreActual();
    const idPeticio = ++this.peticioActualId;

    if (!filtre) {
      this.informeActual.set(null);
      this.carregantInforme.set(false);
      return;
    }

    this.carregantInforme.set(true);
    try {
      const informe = await this.generarInformeUseCase.calcular(filtre);
      if (idPeticio !== this.peticioActualId) return;
      this.informeActual.set(informe);
    } catch (error) {
      if (idPeticio !== this.peticioActualId) return;
      console.error('Error calculant previsualització:', error);
      this.informeActual.set(null);
      this.errorMissatge.set('No s\'ha pogut calcular l\'informe seleccionat.');
    } finally {
      if (idPeticio === this.peticioActualId) {
        this.carregantInforme.set(false);
      }
    }
  }

  async generarIDescarregarExcel() {
    const filtre = this.obtenirFiltreActual();
    if (!filtre || !this.potGenerar()) return;

    this.errorMissatge.set(null);
    this.generant.set(true);
    try {
      console.log('informe:', this.informeActual());
      await this.generarInformeUseCase.exportar(filtre, this.informeActual() ?? undefined);
    } catch (error) {
      console.error('Error generant i descarregant l\'excel:', error);
      this.errorMissatge.set('Hi ha hagut un error en generar o descarregar el fitxer Excel.');
    } finally {
      this.generant.set(false);
    }
  }
}
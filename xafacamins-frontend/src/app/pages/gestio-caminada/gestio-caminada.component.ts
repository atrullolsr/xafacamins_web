import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CAMINADES_SERVICE } from '../../core/domain/ports/caminades-service.interface';
import { SOCIS_SERVICE } from '../../core/domain/ports/socis-service.interface';
import { User } from '../../core/domain/models/user.model';
import { Caminada } from '../../core/domain/models/caminada.model';
import { SelectOption } from '../../core/domain/models/select-option.model';
import { FormModalCaminadaComponent } from '../../components/form-modal-caminada/form-modal-caminada.component';
import { SelectCustomComponent } from '../../components/select-custom/select-custom.component';
import { ButtonCustomComponent } from '../../components/button-custom/button-custom.component';
import { TimeUtils } from '../../utils/time.utils';
import { ModalUtils } from '../../utils/modal.utils';

@Component({
  selector: 'app-gestio-caminada',
  standalone: true,
  imports: [CommonModule, FormsModule, FormModalCaminadaComponent, SelectCustomComponent, ButtonCustomComponent],
  templateUrl: './gestio-caminada.component.html',
  styleUrls: ['./gestio-caminada.component.scss']
})
export class GestioCaminadaComponent implements OnInit {
  private caminadesService = inject(CAMINADES_SERVICE);
  private socisService = inject(SOCIS_SERVICE);

  // Signals del Port
  public caminades = this.caminadesService.caminades;
  public socis = this.socisService.socis;

  // Signals d'Estat Local
  public caminadaActual = signal<Caminada | null>(null);
  public carregant = signal<boolean>(true);
  public guardantAssistencia = signal<boolean>(false);

  // Estat d'assistents i selecció
  public assistents = signal<User[]>([]);
  public sociSeleccionat = signal<number | null>(null);

  // Comprovació si la caminada actual és de FUTUR
  public esCaminadaFutura = computed(() => {
    const caminada = this.caminadaActual();
    if (!caminada || !caminada.data) return false;

    const dataCaminada = this.parseData(caminada.data);
    if (!dataCaminada) return false;

    const avui = new Date();
    avui.setHours(0, 0, 0, 0);

    return this.aIniciDeDia(dataCaminada) > avui.getTime();
  });

  // Opcions de caminades per al CustomSelect
  public opcionsCaminadesSelect = computed<SelectOption<string>[]>(() => {
    return this.caminades().map(c => {
      const id = c.idCaminada;
      const nom = c.nomCaminada || 'Caminada sense nom';
      const dataFormatada = TimeUtils.formatData(c.data);

      return {
        label: dataFormatada ? `${id} - ${nom} (${dataFormatada})` : nom,
        value: c.idCaminada
      };
    });
  });

  private toSociId(valor: unknown): number | null {
    if (valor === null || valor === undefined || valor === '') return null;
    const num = Number(valor);
    return Number.isInteger(num) && num > 0 ? num : (Number.isNaN(num) ? null : num);
  }

  private parseData(valor: unknown): Date | null {
    if (!valor) return null;
    if (valor instanceof Date) return isNaN(valor.getTime()) ? null : valor;

    const str = String(valor).trim();

    // Suport per a format DD/MM/YYYY
    const matchDdMmYyyy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (matchDdMmYyyy) {
      const dia = Number(matchDdMmYyyy[1]);
      const mes = Number(matchDdMmYyyy[2]) - 1;
      const any = Number(matchDdMmYyyy[3]);
      const d = new Date(any, mes, dia);
      return isNaN(d.getTime()) ? null : d;
    }

    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }

  private aIniciDeDia(data: Date): number {
    return new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime();
  }

  private obtenirDataAltaSoci(soci: User): Date | null {
    const u = soci as unknown as Record<string, unknown>;
    return this.parseData(u['data_alta'] ?? u['dataAlta'] ?? u['alta'] ?? u['created']);
  }

  private obtenirDataBaixaSoci(soci: User): Date | null {
    const u = soci as unknown as Record<string, unknown>;
    return this.parseData(u['data_baixa'] ?? u['dataBaixa'] ?? u['baixa']);
  }

  private sociActiuEnData(soci: User, dataCaminadaRaw: Date | string | null | undefined): boolean {
    const dataCaminada = this.parseData(dataCaminadaRaw);
    if (!dataCaminada) return true;

    const caminadaDia = this.aIniciDeDia(dataCaminada);

    const dataAlta = this.obtenirDataAltaSoci(soci);
    if (dataAlta) {
      const altaDia = this.aIniciDeDia(dataAlta);
      if (caminadaDia < altaDia) return false;
    }

    const dataBaixa = this.obtenirDataBaixaSoci(soci);
    if (dataBaixa) {
      const baixaDia = this.aIniciDeDia(dataBaixa);
      if (caminadaDia >= baixaDia) return false;
    }

    return true;
  }

  // Opcions de socis filtrades i ordenades numèricament per al CustomSelect
  public opcionsSocisSelect = computed<SelectOption<string>[]>(() => {
    const assistentsUserIds = new Set(
      this.assistents()
        .map(a => this.toSociId(a.idUsuari))
        .filter((id): id is number => id !== null)
    );
    const caminada = this.caminadaActual();

    const socisOrdenats = [...this.socis()].sort((a, b) => {
      const numA = this.toSociId(a.idUsuari) ?? 0;
      const numB = this.toSociId(b.idUsuari) ?? 0;
      return numA - numB;
    });

    return socisOrdenats
      .filter(s => {
        const idSoci = this.toSociId(s.idUsuari);
        return idSoci !== null && !assistentsUserIds.has(idSoci);
      })
      .filter(s => this.sociActiuEnData(s, caminada?.data))
      .map(s => {
        const idSoci = this.toSociId(s.idUsuari) ?? s.idUsuari;
        return {
          label: `#${idSoci} - ${s.nom} ${s.cognoms || ''}`.trim(),
          value: String(idSoci)
        };
      });
  });

  async ngOnInit(): Promise<void> {
    this.carregant.set(true);
    try {
      await Promise.all([
        this.caminadesService.carregarCaminades(),
        this.socisService.carregarSocis()
      ]);

      if (this.caminades().length > 0) {
        await this.carregarDadesCaminada(this.caminades()[0].idCaminada);
      }
    } catch (error) {
      console.error('Error inicialitzant dades:', error);
    } finally {
      this.carregant.set(false);
    }
  }

  async seleccionarCaminada(val: Caminada | string): Promise<void> {
    const idCaminada = typeof val === 'string' ? val : val?.idCaminada;
    if (!idCaminada) return;

    const caminada = this.caminades().find(c => c.idCaminada === idCaminada) || null;
    this.caminadaActual.set(caminada);
    this.sociSeleccionat.set(null);
    await this.carregarDadesCaminada(idCaminada);
  }

  async carregarDadesCaminada(idCaminada: string): Promise<void> {
    const caminada = this.caminades().find(c => c.idCaminada === idCaminada) || null;
    this.caminadaActual.set(caminada);

    if (caminada) {
      await this.carregarAssistencies(caminada.idCaminada);
    }
  }

  async seleccionarSoci(idSociRaw: string | number | null): Promise<void> {
    const idSoci = this.toSociId(idSociRaw);
    if (this.esCaminadaFutura() || idSoci === null) return;

    const soci = this.socis().find(s => this.toSociId(s.idUsuari) === idSoci);
    const caminada = this.caminadaActual();

    if (!soci || !caminada) return;

    if (!this.sociActiuEnData(soci, caminada.data)) {
      alert(`El soci #${idSoci} no estava d'alta o ja estava de baixa en la data d'aquesta caminada.`);
      this.sociSeleccionat.set(null);
      return;
    }

    const jaAssisteix = this.assistents().some(a => this.toSociId(a.idUsuari) === idSoci);
    if (jaAssisteix) {
      this.sociSeleccionat.set(null);
      return;
    }

    this.guardantAssistencia.set(true);
    try {
      await this.caminadesService.toggleAssistencia(caminada.idCaminada, String(idSoci));
      await this.carregarAssistencies(caminada.idCaminada);
    } catch (error) {
      console.error('Error afegint assistència:', error);
    } finally {
      this.sociSeleccionat.set(null);
      this.guardantAssistencia.set(false);
    }
  }

  async eliminarAssistencia(val: User | string | number): Promise<void> {
    if (this.esCaminadaFutura()) return;

    const idSoci = this.toSociId(typeof val === 'object' && val !== null ? val.idUsuari : val);
    if (idSoci === null) return;

    try {
      const caminada = this.caminadaActual();
      if (!caminada) return;

      await this.caminadesService.toggleAssistencia(caminada.idCaminada, String(idSoci));
      await this.carregarAssistencies(caminada.idCaminada);
    } catch (error) {
      console.error('Error eliminant assistència:', error);
    }
  }

  async carregarAssistencies(idCaminada: string): Promise<void> {
    const assistenciesRecords = await this.caminadesService.getAssistenciesCaminada(idCaminada);
    const userIdsAssistents = new Set(
      assistenciesRecords
        .map(a => this.toSociId(a.idUsuari ?? (a as unknown as Record<string, unknown>)['id_soci']))
        .filter((id): id is number => id !== null)
    );

    // Filtrem i ordenem numèricament els assistents confirmats
    const llistaAssistents = this.socis()
      .filter(s => {
        const idSoci = this.toSociId(s.idUsuari);
        return idSoci !== null && userIdsAssistents.has(idSoci);
      })
      .sort((a, b) => (this.toSociId(a.idUsuari) ?? 0) - (this.toSociId(b.idUsuari) ?? 0));

    this.assistents.set(llistaAssistents);
  }

  public modalCaminada = new ModalUtils(async () => {
    await this.caminadesService.carregarCaminades();
    if (this.caminades().length > 0) {
      await this.carregarDadesCaminada(this.caminades()[0].idCaminada);
    }
  });

  public modalSoci = new ModalUtils<User>(async () => {
    await this.socisService.carregarSocis();
  });
}
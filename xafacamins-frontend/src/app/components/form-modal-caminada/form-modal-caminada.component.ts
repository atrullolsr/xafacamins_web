import { Component, inject, signal, input, output, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CAMINADES_SERVICE } from '../../core/domain/ports/caminades-service.interface';
import { Caminada } from '../../core/domain/models/caminada.model';
import { TimeUtils } from '../../utils/time.utils';
import { ButtonCustomComponent } from '../button-custom/button-custom.component';

@Component({
  selector: 'app-form-modal-caminada',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonCustomComponent],
  templateUrl: './form-modal-caminada.component.html',
  styleUrls: ['./form-modal-caminada.component.scss']
})
export class FormModalCaminadaComponent implements OnInit {
  private caminadesService = inject(CAMINADES_SERVICE);
  public anyActual = new Date().getFullYear();

  // Inputs i Outputs
  caminada = input<Caminada | null>(null);
  caminadesExistents = input<Caminada[]>([]);
  tancat = output<void>();
  guardat = output<void>();
  esEdicio = computed(() => !!this.caminada()?.idCaminada);

  // Form Fields
  idCaminadaInput = signal<string>('');
  nomCaminadaInput = signal<string>('');
  dataInput = signal<string>('');
  kmInput = signal<number>(0);
  duracioInput = signal<string>('00:00:00');
  ubicacioInput = signal<string>('');
  descripcioInput = signal<string>('');
  dificultatInput = signal<number>(1);
  activaInput = signal<boolean>(true);

  guardant = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  // Memòria cau local per guardar les caminades i utilitzar-les en qualsevol moment
  private llistaCaminadesCache: Caminada[] = [];

  async ngOnInit(): Promise<void> {
    const cam = this.caminada();

    // 1. Obtenim les caminades: primer de l'input del pare, o si no, directament del servei de manera autònoma
    let llista = this.caminadesExistents();
    if (!llista || llista.length === 0) {
      try {
        llista = await this.caminadesService.getCaminades?.() || [];
      } catch (error) {
        console.error('Error en carregar les caminades des del modal:', error);
        llista = [];
      }
    }
    this.llistaCaminadesCache = llista;

    if (cam) {
      const rawCam = cam as unknown as Record<string, unknown>;
      this.idCaminadaInput.set(cam.idCaminada || '');
      this.nomCaminadaInput.set(cam.nomCaminada || '');

      if (cam.data) {
        const d = cam.data instanceof Date ? cam.data : new Date(cam.data);
        if (!isNaN(d.getTime())) {
          this.dataInput.set(d.toISOString().split('T')[0]);
        }
      }

      this.kmInput.set(Number(cam.kmReals) || 0);
      this.duracioInput.set(TimeUtils.formatMinutsAHores(cam.tempsReal || 0));
      this.ubicacioInput.set(cam.ubicacio || '');
      this.descripcioInput.set(cam.descripcio || '');
      this.dificultatInput.set(Number(cam.dificultat) || 1);
      this.activaInput.set(rawCam['activa'] !== undefined ? Boolean(rawCam['activa']) : true);
    } else {
      // Quan creem una caminada nova:
      const avuiStr = new Date().toISOString().split('T')[0];
      this.dataInput.set(avuiStr);
      this.idCaminadaInput.set(this.calcularSeguentIdCaminada(avuiStr));
      this.activaInput.set(true);
    }
  }

  /**
   * Calcula el següent ID de 8 dígits (YYYY + 4 dígits correlatius) per a l'any de la data triada.
   */
  private calcularSeguentIdCaminada(dataStr: string): string {
    const dataObj = new Date(dataStr);
    const any = !isNaN(dataObj.getTime()) ? dataObj.getFullYear().toString() : new Date().getFullYear().toString();
    const prefix = any;

    const correlatius = this.llistaCaminadesCache
      .map(c => {
        const id = (c?.idCaminada || (c as unknown as Record<string, unknown>)?.['id_caminada'])?.toString() || '';
        const dataCaminada = c?.data ? new Date(c.data) : null;
        const anyCaminada = dataCaminada && !isNaN(dataCaminada.getTime()) ? dataCaminada.getFullYear().toString() : '';

        return (id.startsWith(prefix) || anyCaminada === prefix) ? id : '';
      })
      .filter(id => id.length > 0 && id.startsWith(prefix))
      .map(id => {
        const ultims4 = id.slice(-4);
        const num = parseInt(ultims4, 10);
        return isNaN(num) ? 0 : num;
      });

    const maxim = correlatius.length > 0 ? Math.max(...correlatius) : 0;
    const seguent = maxim + 1;

    return `${prefix}${seguent.toString().padStart(4, '0')}`;
  }

  onDataChange(novaData: string) {
    this.dataInput.set(novaData);

    // Recalcula automàticament l'ID quan l'usuari canvia la data
    if (!this.esEdicio() && novaData) {
      this.idCaminadaInput.set(this.calcularSeguentIdCaminada(novaData));
    }
  }

  async guardar(): Promise<void> {
    if (this.guardant()) return;
    this.errorMsg.set(null);

    if (!this.esEdicio()) {
      const idActual = this.idCaminadaInput().trim();
      const jaExisteix = this.llistaCaminadesCache.some(c => c.idCaminada === idActual);

      if (jaExisteix) {
        this.errorMsg.set(`L'ID de caminada "${idActual}" ja existeix. Tria un altre identificador.`);
        return;
      }
    }

    this.guardant.set(true);

    try {
      let dataUtc: Date | null = null;
      if (this.dataInput()) {
        const [year, month, day] = this.dataInput().split('-').map(Number);
        dataUtc = new Date(Date.UTC(year, month - 1, day));
      }

      const payload: Caminada & { activa: boolean } = {
        idCaminada: this.idCaminadaInput(),
        nomCaminada: this.nomCaminadaInput(),
        data: dataUtc,
        kmReals: Number(this.kmInput()),
        tempsReal: TimeUtils.hhmmToMinuts(this.duracioInput()),
        ubicacio: this.ubicacioInput(),
        descripcio: this.descripcioInput(),
        dificultat: Number(this.dificultatInput()) as 1 | 2 | 3,
        activa: this.activaInput(),
      };

      await this.caminadesService.guardarCaminada(this.idCaminadaInput(), payload);

      this.guardat.emit();
    } catch (error) {
      console.error('Error guardant la caminada:', error);
      this.errorMsg.set("S'ha produït un error en guardar la caminada a la base de dades.");
    } finally {
      this.guardant.set(false);
    }
  }

  cancelar(): void {
    this.tancat.emit();
  }
}
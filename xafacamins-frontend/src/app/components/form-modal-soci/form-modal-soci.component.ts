import { Component, inject, signal, input, output, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SOCIS_SERVICE } from '../../core/domain/ports/socis-service.interface';
import { User } from '../../core/domain/models/user.model';
import { ButtonCustomComponent } from '../button-custom/button-custom.component';

@Component({
  selector: 'app-form-modal-soci',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonCustomComponent],
  templateUrl: './form-modal-soci.component.html',
  styleUrls: ['./form-modal-soci.component.scss']
})
export class FormModalSociComponent implements OnInit {
  private socisService = inject(SOCIS_SERVICE);

  // Inputs i Outputs amb Signals
  soci = input<User | null>(null);
  proximNumeroSoci = input<number | null>(null);
  tancat = output<void>();
  guardat = output<void>();
  esEdicio = computed(() => !!this.soci()?.idUsuari);

  // Camps del formulari
  sociIdInput = signal<string | number | null>(null);
  usernameInput = signal<string>('');
  dniInput = signal<string>('');
  telefonInput = signal<string>('');
  nomInput = signal<string>('');
  cognomsInput = signal<string>('');
  dataNaixementInput = signal<string>('');
  sexeInput = signal<string>('');
  poblacioInput = signal<string>('');
  provinciaInput = signal<string>('');
  dataAltaInput = signal<string>('');
  dataBaixaInput = signal<string>('');
  motiuBaixaInput = signal<string>('');

  guardant = signal<boolean>(false);

  private formatInputDate(valor: unknown): string {
    if (!valor) return '';
    const d = valor instanceof Date ? valor : new Date(String(valor));
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  }

  private formatSoci4Digits(num: string | number | null | undefined): string {
    const clean = String(num ?? '').replace(/\D/g, '');
    return clean ? clean.padStart(4, '0') : '';
  }

  async ngOnInit(): Promise<void> {
    const soci = this.soci();
    const avuiIso = new Date().toISOString().split('T')[0];

    if (soci) {
      const u = soci as unknown as Record<string, unknown>;
      const idActual = soci.idUsuari || '';
      this.sociIdInput.set(idActual);
      this.usernameInput.set(String(u['username'] ?? this.formatSoci4Digits(idActual)));
      this.dniInput.set(String(u['dni'] ?? ''));
      this.telefonInput.set(String(u['telefon'] ?? u['tel'] ?? ''));
      this.nomInput.set(soci.nom || '');
      this.cognomsInput.set(soci.cognoms || '');
      this.dataNaixementInput.set(this.formatInputDate(soci.dataNaixement));
      this.sexeInput.set(String(u['sexe'] ?? ''));
      this.poblacioInput.set(String(u['poblacio'] ?? u['població'] ?? ''));
      this.provinciaInput.set(String(u['provincia'] ?? u['província'] ?? ''));
      this.dataAltaInput.set(this.formatInputDate(u['data_alta'] ?? u['dataAlta'] ?? soci.created) || avuiIso);
      this.dataBaixaInput.set(this.formatInputDate(u['data_baixa'] ?? u['dataBaixa']));
      this.motiuBaixaInput.set(String(u['motiu_baixa'] ?? u['motiuBaixa'] ?? ''));
    } else {
      this.dataAltaInput.set(avuiIso);
      const seguentId = await this.calcularProximIdSoci();
      this.onSociIdChange(seguentId);
    }
  }

  onSociIdChange(valor: string | number | null): void {
    this.sociIdInput.set(valor);
    if (!this.esEdicio()) {
      this.usernameInput.set(this.formatSoci4Digits(valor));
    }
  }

  private async calcularProximIdSoci(): Promise<number> {
    if (this.proximNumeroSoci() !== null) {
      return Number(this.proximNumeroSoci());
    }

    try {
      const srv = this.socisService as unknown as {
        socis?: () => User[];
        getSocis?: () => Promise<User[]>;
      };

      const llista: User[] = typeof srv.socis === 'function'
        ? srv.socis()
        : typeof srv.getSocis === 'function'
          ? await srv.getSocis()
          : [];

      const maxId = llista.reduce((max, s) => Math.max(max, Number(s.idUsuari) || 0), 0);
      return maxId + 1;
    } catch {
      return 1;
    }
  }

  async guardar(): Promise<void> {
    if (this.guardant()) return;
    this.guardant.set(true);

    try {
      const idSociNum = Number(this.sociIdInput());
      const idSoci = this.soci()?.idUsuari || idSociNum;
      const usernameFinal = this.usernameInput().trim() || this.formatSoci4Digits(idSociNum);

      const payload: Record<string, unknown> = {
        idUsuari: idSociNum,
        id_soci: idSociNum,
        username: usernameFinal,
        dni: this.dniInput().trim() || null,
        telefon: this.telefonInput().trim() || null,
        nom: this.nomInput().trim(),
        cognoms: this.cognomsInput().trim(),
        dataNaixement: this.dataNaixementInput(),
        sexe: this.sexeInput(),
        poblacio: this.poblacioInput().trim(),
        provincia: this.provinciaInput().trim(),
        data_alta: this.dataAltaInput() || null,
        data_baixa: this.dataBaixaInput() || null,
        motiu_baixa: this.motiuBaixaInput().trim() || null
      };

      await this.socisService.guardarSoci(idSoci as string | number, payload as unknown as User);
      this.guardat.emit();
    } catch (error) {
      console.error('Error guardant el soci:', error);
      alert('Error en guardar les dades del soci.');
    } finally {
      this.guardant.set(false);
    }
  }

  cancelar(): void {
    this.tancat.emit();
  }
}
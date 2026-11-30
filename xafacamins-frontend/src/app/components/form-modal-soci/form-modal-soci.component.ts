import { Component, inject, signal, input, output, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SOCIS_SERVICE } from '../../core/domain/ports/socis-service.interface';
import { User, SexeSoci } from '../../core/domain/models/user.model';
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

  nomInput = signal<string>('');
  cognomsInput = signal<string>('');
  sexeInput = signal<SexeSoci>('');
  dniInput = signal<string>('');
  dataNaixementInput = signal<string>('');
  targetaSanitariaInput = signal<string>('');
  direccioInput = signal<string>('');
  CPInput = signal<string>('');
  municipiInput = signal<string>('');
  telefonInput = signal<string>('');
  emailInput = signal<string>('');
  dataAltaInput = signal<string>('');
  dataBaixaInput = signal<string>('');
  motiuBaixaInput = signal<string>('');

  guardant = signal<boolean>(false);

  private formatInputDate(valor: unknown): string {
    if (!valor) return '';
    const d = valor instanceof Date ? valor : new Date(String(valor));
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  }

  private formatUsernamePerDefecte(num: string | number | null | undefined): string {
    const clean = String(num ?? '').trim();
    if (!clean) return '';
    return clean.length < 3 ? clean.padStart(3, '0') : clean;
  }

  private normalitzarSexe(valor: unknown): SexeSoci {
    const s = String(valor ?? '').trim();
    if (s === 'H' || s === 'D' || s === 'A') return s;
    return '';
  }

  async ngOnInit(): Promise<void> {
    const soci = this.soci();
    const avuiIso = new Date().toISOString().split('T')[0];

    if (soci) {
      const u = soci as unknown as Record<string, unknown>;
      const idActual = soci.idUsuari ?? u['id_soci'] ?? '';

      this.sociIdInput.set(idActual);
      this.usernameInput.set(
        String(u['username'] ?? soci.username ?? this.formatUsernamePerDefecte(idActual))
      );
      this.nomInput.set(soci.nom || '');
      this.cognomsInput.set(soci.cognoms || '');
      this.sexeInput.set(this.normalitzarSexe(soci.sexe ?? u['sexe']));
      this.dniInput.set(String(soci.dni ?? u['dni'] ?? ''));
      this.dataNaixementInput.set(
        this.formatInputDate(soci.dataNaixement ?? u['data_naixement'])
      );
      this.targetaSanitariaInput.set(
        String(soci.targetaSanitaria ?? u['targeta_sanitaria'] ?? '')
      );
      this.direccioInput.set(String(u['direccio'] ?? ''));
      this.CPInput.set(String(soci.codiPostal ?? u['codi_postal'] ?? ''));
      this.municipiInput.set(String(soci.municipi ?? u['municipi'] ?? ''));
      this.telefonInput.set(String(soci.telefon ?? u['telefon'] ?? u['tel'] ?? ''));
      this.emailInput.set(String(soci.email ?? u['email'] ?? ''));
      this.dataAltaInput.set(
        this.formatInputDate(soci.dataAlta ?? u['data_alta'] ?? soci.created) || avuiIso
      );
      this.dataBaixaInput.set(
        this.formatInputDate(soci.dataBaixa ?? u['data_baixa'])
      );
      this.motiuBaixaInput.set(
        String(soci.motiuBaixa ?? u['motiu_baixa'] ?? '')
      );
    } else {
      this.dataAltaInput.set(avuiIso);
      const seguentId = await this.calcularProximIdSoci();
      this.sociIdInput.set(seguentId);
      this.usernameInput.set(this.formatUsernamePerDefecte(seguentId));
    }
  }

  onSociIdChange(valor: string | number | null): void {
    this.sociIdInput.set(valor);
    if (!this.esEdicio()) {
      this.usernameInput.set(this.formatUsernamePerDefecte(valor));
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
      const idSoci = this.soci()?.idUsuari ?? idSociNum;
      const usernameFinal =
        this.usernameInput().trim() || this.formatUsernamePerDefecte(idSociNum);

      const sexeNet = this.normalitzarSexe(this.sexeInput());
      const dniNet = this.dniInput().trim() || undefined;
      const targetaNet = this.targetaSanitariaInput().trim() || undefined;
      const direccioNet = this.direccioInput().trim() || undefined;
      const cpNet = this.CPInput().trim() || undefined;
      const municipiNet = this.municipiInput().trim() || undefined;
      const telefonNet = this.telefonInput().trim() || undefined;
      const emailNet = this.emailInput().trim() || '';
      const dataNaixNet = this.dataNaixementInput() || null;
      const dataAltaNet = this.dataAltaInput() || null;
      const dataBaixaNet = this.dataBaixaInput() || null;
      const motiuBaixaNet = this.motiuBaixaInput().trim() || undefined;

      const payload: Record<string, unknown> = {
        // Model User (Angular)
        idUsuari: idSociNum,
        username: usernameFinal,
        nom: this.nomInput().trim(),
        cognoms: this.cognomsInput().trim(),
        rol: this.soci()?.rol || 'soci',
        sexe: sexeNet,
        dni: dniNet,
        dataNaixement: dataNaixNet,
        targetaSanitaria: targetaNet,
        codiPostal: cpNet,
        municipi: municipiNet,
        telefon: telefonNet,
        email: emailNet,
        dataAlta: dataAltaNet,
        dataBaixa: dataBaixaNet,
        motiuBaixa: motiuBaixaNet,

        // Camps de col·lecció (PocketBase)
        id_soci: idSociNum,
        data_naixement: dataNaixNet,
        targeta_sanitaria: targetaNet || null,
        direccio: direccioNet || null,
        codi_postal: cpNet || null,
        data_alta: dataAltaNet,
        data_baixa: dataBaixaNet,
        motiu_baixa: motiuBaixaNet || null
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
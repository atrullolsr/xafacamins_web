import { Component, inject, signal, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';
import { User } from '../../core/domain/models/user.model';
import { ButtonCustomComponent } from '../button-custom/button-custom.component';

@Component({
  selector: 'app-form-modal-canvi-contrasenya',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonCustomComponent],
  templateUrl: './form-modal-canvi-contrasenya.component.html',
  styleUrls: ['./form-modal-canvi-contrasenya.component.scss']
})
export class FormModalCanviContrasenyaComponent {
  private authService = inject(AUTH_SERVICE);

  // Input directe amb el número/cadena del soci (ex: 104 o "104")
  soci = input<User | null>(null);
  tancat = output<void>();
  guardat = output<void>();

  esAdmin = computed(() => this.authService.currentUser()?.rol === 'admin');

  vellaContrasenyaInput = signal<string>('');
  novaContrasenyaInput = signal<string>('');
  confirmarContrasenyaInput = signal<string>('');

  guardant = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  esFormulariValid = computed(() => {
    const vella = this.vellaContrasenyaInput().trim();
    const nova = this.novaContrasenyaInput().trim();
    const confirm = this.confirmarContrasenyaInput().trim();

    if (nova.length < 8 || nova !== confirm) {
      return false;
    }

    return this.esAdmin() ? true : vella.length > 0;
  });

  async guardar(): Promise<void> {
    if (this.guardant() || !this.esFormulariValid()) return;

    const vella = this.vellaContrasenyaInput().trim();
    const nova = this.novaContrasenyaInput().trim();

    // Extrec l'idUsuari de l'objecte soci (si existeix) o de l'usuari actual, i el passo a string
    const sociObj = this.soci();
    const targetId = sociObj?.idUsuari 
      ? String(sociObj.idUsuari) 
      : this.authService.currentUser()?.idUsuari?.toString();

    this.guardant.set(true);
    this.errorMsg.set(null);

    try {
      await this.authService.canviarPassword(
        nova,
        vella || undefined,
        targetId
      );

      this.guardat.emit();
    } catch (error) {
      console.error('Error canviant la contrasenya:', error);
      this.errorMsg.set('No s\'ha pogut canviar la contrasenya. Revisa les dades.');
    } finally {
      this.guardant.set(false);
    }
  }

  cancelar(): void {
    this.tancat.emit();
  }
}
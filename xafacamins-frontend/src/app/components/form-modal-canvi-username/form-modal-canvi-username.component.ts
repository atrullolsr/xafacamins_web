import { Component, inject, signal, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';
import { User } from '../../core/domain/models/user.model';
import { ButtonCustomComponent } from '../button-custom/button-custom.component';

@Component({
  selector: 'app-form-modal-canvi-username',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonCustomComponent],
  templateUrl: './form-modal-canvi-username.component.html',
  styleUrls: ['./form-modal-canvi-username.component.scss']
})
export class FormModalCanviUsernameComponent {
  private authService = inject(AUTH_SERVICE);

  soci = input<User | null>(null);
  tancat = output<void>();
  guardat = output<void>();

  usuariObjectiu = computed(() => this.soci() ?? this.authService.currentUser());
  usernameActual = computed(() => this.usuariObjectiu()?.username ?? '');

  nouUsernameInput = signal<string>('');
  guardant = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  esFormulariValid = computed(() => {
    const nou = this.nouUsernameInput().trim();
    const actual = this.usernameActual().trim();
    return nou.length >= 3 && !/\s/.test(nou) && nou.toLowerCase() !== actual.toLowerCase();
  });

  async guardar(): Promise<void> {
    if (this.guardant() || !this.esFormulariValid()) return;

    const nouUsername = this.nouUsernameInput().trim();
    const targetId = this.usuariObjectiu()?.idUsuari
      ? String(this.usuariObjectiu()!.idUsuari)
      : undefined;

    this.guardant.set(true);
    this.errorMsg.set(null);

    try {
      const jaExisteix = await this.authService.existeixUsername(nouUsername, targetId);
      if (jaExisteix) {
        this.errorMsg.set("Aquest nom d'usuari ja està en ús. Tria'n un altre.");
        return;
      }

      await this.authService.canviarUsername(nouUsername, targetId);
      this.guardat.emit();
    } catch (error: any) {
      console.error('Error canviant el username:', error);

      if (error?.response?.data?.username?.code === 'validation_not_unique') {
        this.errorMsg.set("Aquest nom d'usuari ja està en ús. Tria'n un altre.");
      } else {
        this.errorMsg.set("No s'ha pogut canviar el nom d'usuari. Revisa les dades.");
      }
    } finally {
      this.guardant.set(false);
    }
  }

  cancelar(): void {
    this.tancat.emit();
  }
}
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private authService = inject(AUTH_SERVICE);
  private router = inject(Router);

  username = '';
  contrasenya = '';

  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  async onSubmit(): Promise<void> {
    const cleanUsername = this.username.trim();

    if (!cleanUsername || !this.contrasenya) {
      this.errorMessage.set('Si us plau, omple tots els camps obligatoris.');
      return;
    }

    this.errorMessage.set(null);
    this.isLoading.set(true);

    try {
      await this.authService.login({
        username: cleanUsername,
        pass: this.contrasenya
      });

      await this.router.navigate(['/caminades']);
    } catch (error) {
      console.error("Error durant l'autenticació:", error);

      const err = error as { status?: number; message?: string };

      if (err?.status === 400 || err?.message?.includes('400')) {
        this.errorMessage.set("El nom d'usuari o la contrasenya no són correctes.");
      } else if (err?.status === 0) {
        this.errorMessage.set('No es pot establir connexió amb el servidor.');
      } else {
        this.errorMessage.set("S'ha produït un error en accedir. Torna-ho a provar.");
      }
    } finally {
      this.isLoading.set(false);
    }
  }
}
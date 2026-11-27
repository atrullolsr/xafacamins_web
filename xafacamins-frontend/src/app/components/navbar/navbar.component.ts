import { Component, inject, computed, signal, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AUTH_SERVICE } from '../../core/domain/ports/auth-service.interface';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
  public authService = inject(AUTH_SERVICE);
  private router = inject(Router);
  private elementRef = inject(ElementRef);

  public menuObert = signal<boolean>(false);
  public dropdownAdminObert = signal<boolean>(false);

  public currentUser = this.authService.currentUser;
  public isAuthenticated = computed(() => !!this.currentUser());
  public isAdmin = computed(() => this.currentUser()?.rol === 'admin');

  public toggleMenu(): void {
    this.menuObert.update(v => !v);
  }

  public tancarMenu(): void {
    this.menuObert.set(false);
    this.dropdownAdminObert.set(false);
  }

  // 💡 Commuta (obre / tanca) en fer clic al botó
  public toggleDropdownAdmin(event: Event): void {
    event.stopPropagation();
    this.dropdownAdminObert.update(v => !v);
  }

  // 💡 Tanca el menú si es fa clic fora del component
  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!this.elementRef.nativeElement.contains(target)) {
      this.dropdownAdminObert.set(false);
    }
  }

  async logout(): Promise<void> {
    this.tancarMenu();
    await this.authService.logout();
    await this.router.navigate(['/login']);
  }
}
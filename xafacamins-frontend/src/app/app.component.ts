import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NavbarComponent as Navbar} from './components/navbar/navbar.component';
import { AUTH_SERVICE } from './core/domain/ports/auth-service.interface';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, Navbar],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'xafacamins-frontend';
  pbService = inject(AUTH_SERVICE); // Permet amagar/mostrar la Navbar segons l'estat d'autenticació
}
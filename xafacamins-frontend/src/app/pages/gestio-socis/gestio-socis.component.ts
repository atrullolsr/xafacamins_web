import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { SOCIS_SERVICE } from '../../core/domain/ports/socis-service.interface';
import { User } from '../../core/domain/models/user.model';
import { FormModalSociComponent } from '../../components/form-modal-soci/form-modal-soci.component';
import { FormModalCanviContrasenyaComponent } from '../../components/form-modal-canvi-contrasenya/form-modal-canvi-contrasenya.component';
import { ButtonCustomComponent } from '../../components/button-custom/button-custom.component';
import { ModalUtils } from '../../utils/modal.utils';

@Component({
  selector: 'app-gestio-socis',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FormModalSociComponent,
    FormModalCanviContrasenyaComponent,
    ButtonCustomComponent
  ],
  templateUrl: './gestio-socis.component.html',
  styleUrls: ['./gestio-socis.component.scss']
})
export class GestioSocisComponent implements OnInit {
  private socisService = inject(SOCIS_SERVICE);

  // Signals del servei
  public socis = this.socisService.socis;

  // Signals d'estat local
  public carregant = signal<boolean>(true);
  public cerca = signal<string>('');

  // Modals amb ModalUtils
  public modalSoci = new ModalUtils<User>(async () => {
    await this.socisService.carregarSocis();
  });

  public modalContrasenya = new ModalUtils<User>(() => {
    alert('Contrasenya canviada correctament!');
  });

  // Socis filtrats i ordenats numèricament en temps real
  public socisFiltrats = computed(() => {
    const query = this.cerca().trim().toLowerCase();
    const llista = this.socis() || [];

    const llistaOrdenada = [...llista].sort((a, b) => {
      const numA = Number(a.idUsuari) || 0;
      const numB = Number(b.idUsuari) || 0;
      return numA - numB;
    });

    if (!query) return llistaOrdenada;

    return llistaOrdenada.filter(s => {
      const raw = s as unknown as Record<string, unknown>;
      const nomComplet = `${s.nom} ${s.cognoms || ''}`.toLowerCase();
      const numSoci = `#${s.idUsuari}`;
      const idText = String(s.idUsuari ?? '').toLowerCase();
      const email = s.email?.toLowerCase() || '';
      const telefon = String(raw['telefon'] ?? raw['tel'] ?? '').toLowerCase();
      const direccio = String(raw['direccio'] ?? '').toLowerCase();
      const username = String(raw['username'] ?? '').toLowerCase();

      return (
        nomComplet.includes(query) ||
        numSoci.includes(query) ||
        idText.includes(query) ||
        email.includes(query) ||
        telefon.includes(query) ||
        direccio.includes(query) ||
        username.includes(query)
      );
    });
  });

  async ngOnInit(): Promise<void> {
    this.carregant.set(true);
    try {
      await this.socisService.carregarSocis();
    } catch (error) {
      console.error('Error carregant la llista de socis:', error);
    } finally {
      this.carregant.set(false);
    }
  }

  async confirmarEliminacio(soci: User): Promise<void> {
    const confirmacio = confirm(
      `Estàs segur que vols eliminar el soci #${soci.idUsuari} (${soci.nom} ${soci.cognoms || ''})?`
    );

    if (confirmacio) {
      try {
        await this.socisService.eliminarSoci(soci.idUsuari);
      } catch (error) {
        console.error('Error eliminant soci:', error);
        alert('Hi ha hagut un error en eliminar el soci.');
      }
    }
  }
}
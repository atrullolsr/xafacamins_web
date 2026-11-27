import { Component, input, output, signal, computed, ElementRef, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectOption } from '../../core/domain/models/select-option.model';

@Component({
  selector: 'app-select-custom',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './select-custom.component.html',
  styleUrl: './select-custom.component.scss'
})
export class SelectCustomComponent<T = unknown> {
  private elementRef = inject(ElementRef);

  opcions = input<SelectOption<T>[]>([]);
  valorSeleccionat = input<T | null>(null);
  placeholder = input<string>('🔍 Escriu any...');
  placeholderCerca = input<string>('🔍 Escriu any...');
  cercable = input<boolean>(true);
  selecciona = output<T>();

  mostrarDesplegable = signal<boolean>(false);
  textCerca = signal<string>('');
  editant = signal<boolean>(false);

  opcioActual = computed(() => {
    const val = this.valorSeleccionat();
    return this.opcions().find(op => op.value === val) || null;
  });

  // Si hi ha un any seleccionat i no estàs escrivint, mostra el nom de l'opció; si no, queda buit per veure el placeholder "🔍 Escriu any..."
  valorVisibleInput = computed(() => {
    if (this.editant()) {
      return this.textCerca();
    }
    return this.opcioActual()?.label ?? '';
  });

  opcionsFiltrades = computed(() => {
    const cerca = this.textCerca().toLowerCase().trim();
    const llista = this.opcions();

    if (!cerca) return llista;

    return llista.filter(op =>
      op.label.toLowerCase().includes(cerca) ||
      (op.sublabel && op.sublabel.toLowerCase().includes(cerca))
    );
  });

  @HostListener('document:click', ['$event'])
  onClickFora(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.mostrarDesplegable.set(false);
      this.editant.set(false);
      this.textCerca.set('');
    }
  }

  onFocusInput(): void {
    this.mostrarDesplegable.set(true);
    this.editant.set(true);
    this.textCerca.set('');
  }

  toggleDesplegable(event: Event): void {
    event.stopPropagation();
    const nouEstat = !this.mostrarDesplegable();
    this.mostrarDesplegable.set(nouEstat);
    this.editant.set(nouEstat);
    if (!nouEstat) {
      this.textCerca.set('');
    }
  }

  onInputCerca(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.editant.set(true);
    this.textCerca.set(inputEl.value);
    this.mostrarDesplegable.set(true);
  }

  seleccionar(opcio: SelectOption<T>): void {
    if (opcio.disabled) return;

    this.mostrarDesplegable.set(false);
    this.editant.set(false);
    this.textCerca.set('');
    this.selecciona.emit(opcio.value);
  }
}
import { signal } from '@angular/core';

export class ModalUtils<T = void> {
  public isOpen = signal<boolean>(false);
  public data = signal<T | null>(null);

  private onSuccessCallback?: (data?: T) => void | Promise<void>;

  constructor(onSuccess?: (data?: T) => void | Promise<void>) {
    this.onSuccessCallback = onSuccess;
  }

  public open(itemToEdit: T | null = null): void {
    this.data.set(itemToEdit);
    this.isOpen.set(true);
  }

  public close(): void {
    this.isOpen.set(false);
  }

  public toggle(): void {
    this.isOpen.update(v => !v);
  }

  public async handleSuccess(data?: T): Promise<void> {
    this.close();
    if (this.onSuccessCallback) {
      await this.onSuccessCallback(data);
    }
  }
}
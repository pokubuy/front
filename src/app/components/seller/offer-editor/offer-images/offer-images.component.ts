import { Component, DestroyRef, inject, input, model, output, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { IconComponent } from '../../../icon/icon.component';

@Component({
  selector: 'app-offer-images',
  imports: [IconComponent, NgOptimizedImage],
  templateUrl: './offer-images.component.html',
  styleUrl: './offer-images.component.scss',
})
export class OfferImagesComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly images = model<readonly string[]>([]);
  readonly disabled = input(false);
  readonly busyChange = output<boolean>();
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async selectFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || this.busy() || this.disabled()) return;
    this.error.set('');
    if (this.images().length + files.length > 5) {
      this.error.set('Можно добавить не более 5 изображений.');
      return;
    }
    this.busy.set(true);
    this.busyChange.emit(true);
    try {
      const prepared: string[] = [];
      for (const file of files) prepared.push(await this.prepareImage(file));
      if (!this.destroyRef.destroyed) this.images.update((images) => [...images, ...prepared]);
    } catch (error) {
      if (!this.destroyRef.destroyed)
        this.error.set(
          error instanceof Error ? error.message : 'Не удалось загрузить изображение.',
        );
    } finally {
      if (!this.destroyRef.destroyed) {
        this.busy.set(false);
        this.busyChange.emit(false);
      }
    }
  }

  protected remove(index: number): void {
    if (this.busy() || this.disabled()) return;
    this.images.update((images) => images.filter((_, i) => i !== index));
    this.error.set('');
  }

  protected makeCover(index: number): void {
    if (this.busy() || this.disabled()) return;
    this.images.update((images) => [images[index], ...images.filter((_, i) => i !== index)]);
  }

  private async prepareImage(file: File): Promise<string> {
    if (file.size > 10 * 1024 * 1024)
      throw new Error('Размер одного изображения не должен превышать 10 МБ.');
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
    const webp =
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
    if (!(
      (file.type === 'image/jpeg' && jpeg) ||
      (file.type === 'image/png' && png) ||
      (file.type === 'image/webp' && webp)
    )) {
      throw new Error('Выберите изображение в формате JPG, PNG или WebP.');
    }
    // Decode and resize only in response to a browser file selection, never during SSR.
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Не удалось обработать изображение. Попробуйте другой файл.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.85);
    } catch {
      throw new Error('Не удалось прочитать изображение. Попробуйте другой файл.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

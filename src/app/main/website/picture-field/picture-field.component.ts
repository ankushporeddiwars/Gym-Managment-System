import { Component, inject, input, output, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { readPicture } from '../../../../services/gym/picture';

/** A button to pick one or more pictures. They are made smaller before they are used. */
@Component({
  selector: 'app-picture-field',
  standalone: true,
  template: `
    <label class="btn btn-secondary"><input #file type="file" accept="image/*" class="visually-hidden" [multiple]="many()" [disabled]="busy()"
      (change)="read(file)" />{{ busy() ? 'Preparing…' : label() }}</label>
  `,
  styles: `
    label { position: relative; cursor: pointer; }
    label:focus-within { box-shadow: 0 0 0 4px var(--gym-action-ring); }
  `
})
export class PictureFieldComponent {
  private readonly toastr = inject(ToastrService);
  readonly label = input.required<string>();
  readonly many = input(false);
  readonly maxSide = input(1400);
  /** Keeps a transparent background. */
  readonly isLogo = input(false);
  readonly picked = output<string[]>();
  readonly busy = signal(false);

  async read(field: HTMLInputElement): Promise<void> {
    const files = Array.from(field.files ?? []);
    this.busy.set(true);
    const results = await Promise.allSettled(files.map(file => readPicture(file, this.maxSide(), this.isLogo() ? 'image/png' : 'image/jpeg')));
    this.busy.set(false);
    // The same file can be picked again.
    field.value = '';
    const wrong = files.filter((_, i) => results[i].status === 'rejected').map(file => file.name);
    if (wrong.length) {
      this.toastr.error(`Not a picture this browser can read: ${wrong.join(', ')}`);
    }
    const pictures = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
    if (pictures.length) {
      this.picked.emit(pictures);
    }
  }
}

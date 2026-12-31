import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { IGymPhoto } from '../../dataModels/models/IGym';

/** The photos of a gym. A click shows one large. */
@Component({
  selector: 'app-gym-photos',
  standalone: true,
  template: `
    <div class="grid">
      @for (photo of photos(); track $index) {
      <button type="button" [attr.aria-label]="'Show large: ' + nameOf($index)" (click)="show($index)"><img [src]="photo.url" alt="" loading="lazy" /></button>
      }
    </div>
    <dialog #box aria-label="Photo" (click)="$event.target === box && box.close()" (keydown.arrowLeft)="move(-1)" (keydown.arrowRight)="move(1)">
      @if (photos()[open()]; as photo) {
      <img [src]="photo.url" [alt]="nameOf(open())" />
      <div class="bar">
        <span aria-live="polite">{{ photo.caption }} <small>{{ open() + 1 }} of {{ photos().length }}</small></span>
        @if (photos().length > 1) {
        <button type="button" class="gym-button" (click)="move(-1)">Previous</button>
        <button type="button" class="gym-button" (click)="move(1)">Next</button>
        }
        <button type="button" class="gym-button dark" (click)="box.close()">Close</button>
      </div>
      }
    </dialog>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); gap: 0.8rem; }
    .grid button { overflow: hidden; padding: 0; border: 0; border-radius: 1.1rem; background: var(--gym-line); cursor: zoom-in; }
    .grid button:focus-visible { outline: 3px solid var(--gym-main); outline-offset: 2px; }
    .grid img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; transition: transform 0.3s; }
    .grid button:hover img { transform: scale(1.04); }
    dialog { width: fit-content; max-width: min(96vw, 75rem); padding: 0; border: 0; border-radius: 1.1rem; overflow: hidden; }
    dialog::backdrop { background: rgb(0 0 0 / 75%); }
    dialog img { display: block; max-width: 100%; max-height: 76vh; margin: auto; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; padding: 0.9rem 1.1rem; }
    .bar span { flex: 1 1 10rem; }
    small { color: var(--gym-muted); }
  `
})
export class GymPhotosComponent {
  readonly photos = input.required<IGymPhoto[]>();
  readonly open = signal(0);
  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');

  nameOf(index: number): string {
    return this.photos()[index].caption || `Photo ${index + 1}`;
  }

  show(index: number): void {
    this.open.set(index);
    this.box().nativeElement.showModal();
  }

  /** After the last one comes the first one. */
  move(step: number): void {
    this.open.update(index => (index + step + this.photos().length) % this.photos().length);
  }
}

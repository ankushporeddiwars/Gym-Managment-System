import { Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** Shown on pages that are in the menu but not built yet. */
@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [IconComponent],
  template: `
    <section class="sheet">
      <span class="mark"><app-icon name="clock" /></span>
      <h2>{{ title() }} is not built yet</h2>
      @if (features().length) {
      <p>This page will include:</p>
      <ul>
        @for (feature of features(); track feature) { <li><app-icon name="check" />{{ feature }}</li> }
      </ul>
      }
    </section>
  `,
  styles: `
    .sheet { max-width: 34rem; margin: 6vh auto 0; padding: 2.2rem; }
    .mark { display: grid; place-items: center; width: 3.6rem; height: 3.6rem; margin-bottom: 1.1rem; border-radius: 1.1rem; background: var(--gym-accent); }
    h2 { margin-bottom: 0.6rem; }
    p { margin: 0 0 0.6rem; color: var(--gym-muted); }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; gap: 0.7rem; padding: 0.4rem 0; }
    li app-icon { color: var(--gym-main); }
  `
})
export class ComingSoonComponent {
  readonly title = input.required<string>();
  readonly features = input<string[]>([]);
}

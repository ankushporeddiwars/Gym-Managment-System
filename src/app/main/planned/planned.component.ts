import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

/** Placeholder for menu entries that are not built yet (see src/config/planned-modules.ts). */
@Component({
  selector: 'app-planned',
  standalone: true,
  template: `
    <div class="headerTitle">{{ data()['title'] }}</div>
    <hr>
    <p>This page is planned and not built yet. It will include:</p>
    <ul>
      @for (feature of data()['features']; track feature) {
        <li>{{ feature }}</li>
      }
    </ul>
  `
})
export class PlannedComponent {
  // A signal, because Angular reuses this component when moving between planned pages.
  readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });
}

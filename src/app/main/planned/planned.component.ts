import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ComingSoonComponent } from '../shared/coming-soon/coming-soon.component';

/** Placeholder for menu entries that are not built yet (see src/config/planned-modules.ts). */
@Component({
  selector: 'app-planned',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `<app-coming-soon [title]="data()['title']" [features]="data()['features']" />`
})
export class PlannedComponent {
  // A signal, because Angular reuses this component when moving between planned pages.
  readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });
}

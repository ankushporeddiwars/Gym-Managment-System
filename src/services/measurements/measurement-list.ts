import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { IMeasurement } from '../../app/dataModels/models/IMeasurement';
import { dayOf } from '../members/member-status';
import { MeasurementService } from './measurement.service';

/** Loads measurements, the oldest first. Add it to the page's `providers`. */
@Injectable()
export class MeasurementList {
  private readonly service = inject(MeasurementService);

  readonly measurements = signal<IMeasurement[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(userId?: number): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getMeasurements(userId).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.measurements.set(
        // Never mix members, even if the API ignores the question for one of them.
        list.filter(m => !userId || m.userId === userId).map(m => ({ ...m, date: dayOf(m.date) })).sort((a, b) => a.date.localeCompare(b.date))),
      error: () => this.failed.set(true),
    });
  }
}

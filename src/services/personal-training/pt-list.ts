import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { IGymClass } from '../../app/dataModels/models/IGymClass';
import { IPtPlan } from '../../app/dataModels/models/IPtPlan';
import { ClassService } from '../classes/class.service';
import { PtService } from './pt.service';

/** Loads the training plans, and the classes because trainers teach those too. Add it to the page's `providers`. */
@Injectable()
export class PtList {
  private readonly ptService = inject(PtService);
  private readonly classService = inject(ClassService);

  readonly plans = signal<IPtPlan[]>([]);
  readonly classes = signal<IGymClass[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  /** Trainers used before, offered while typing. */
  readonly trainers = computed(() =>
    Array.from(new Set([...this.plans(), ...this.classes()].map(item => item.trainer).filter(Boolean))).sort());

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    // Without the classes a trainer could be booked twice, so both are needed.
    forkJoin({ plans: this.ptService.getPlans(), classes: this.classService.getClasses() })
      .pipe(finalize(() => this.loading.set(false))).subscribe({
        next: ({ plans, classes }) => {
          this.classes.set(classes);
          this.plans.set(plans);
        },
        error: () => this.failed.set(true),
      });
  }
}

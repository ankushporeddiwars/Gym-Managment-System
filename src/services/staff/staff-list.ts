import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { IStaff } from '../../app/dataModels/models/IStaff';
import { dayOf } from '../members/member-status';
import { StaffService } from './staff.service';

/** Loads the staff, by name. Add it to the page's `providers`. */
@Injectable()
export class StaffList {
  private readonly service = inject(StaffService);

  readonly staff = signal<IStaff[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getStaff().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.staff.set(list
        .map(s => ({ ...s, joinedOn: dayOf(s.joinedOn), leftOn: dayOf(s.leftOn) || null }))
        .sort((a, b) => a.name.localeCompare(b.name))),
      error: () => this.failed.set(true),
    });
  }
}

import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { IStaffLeave } from '../../app/dataModels/models/IStaffAttendance';
import { dayOf } from '../members/member-status';
import { StaffAttendanceService } from './staff-attendance.service';

/** Loads the leave requests, the latest first. Add it to the page's `providers`. */
@Injectable()
export class LeaveList {
  private readonly service = inject(StaffAttendanceService);

  readonly leaves = signal<IStaffLeave[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getLeaves().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.leaves.set(list.map(l => ({ ...l, from: dayOf(l.from), to: dayOf(l.to) })).sort((a, b) => b.from.localeCompare(a.from))),
      error: () => this.failed.set(true),
    });
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize, Observable } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { LeaveList } from '../../../../services/staff/leave-list';
import { StaffAttendanceService } from '../../../../services/staff/staff-attendance.service';
import { leaveDays } from '../../../../services/staff/staff-days';
import { StaffList } from '../../../../services/staff/staff-list';
import { hasLeft } from '../../../../services/staff/staff-plan';
import { ISaveStaffLeave, IStaffLeave, leaveKinds, LeaveStatus } from '../../../dataModels/models/IStaffAttendance';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../../services/server-problem';

/** Writes down leave requests, and approves or refuses them. The page around it provides the lists. */
@Component({
  selector: 'app-staff-leave',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './staff-leave.component.html',
  styles: `
    .actions { white-space: nowrap; }
    .actions > * + * { margin-left: 0.4rem; }
    small { display: block; color: var(--gym-muted); }
    td:nth-child(4) { min-width: 9rem; }
  `
})
export class StaffLeaveComponent {
  readonly staff = inject(StaffList);
  readonly list = inject(LeaveList);
  private readonly service = inject(StaffAttendanceService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly kinds = leaveKinds;
  readonly badge: Record<LeaveStatus, string> = { Requested: 'text-bg-warning', Approved: 'text-bg-success', Refused: 'text-bg-secondary' };
  readonly people = computed(() => this.staff.staff().filter(s => !hasLeft(s)));
  /** Those to decide first. */
  readonly rows = computed(() => this.list.leaves().map(leave => {
    const person = this.staff.staff().find(s => s.staffId === leave.staffId);
    return { leave, name: person?.name ?? `Staff ${leave.staffId}`, days: person ? leaveDays(person, leave.from, leave.to) : null };
  }).sort((a, b) => Number(b.leave.status === 'Requested') - Number(a.leave.status === 'Requested')));

  readonly open = signal(false);
  readonly busy = signal(false);
  readonly form = new FormGroup({
    staffId: new FormControl<number | null>(null, Validators.required),
    kind: new FormControl(leaveKinds[0], { nonNullable: true }),
    from: new FormControl<Date | null>(null, Validators.required),
    to: new FormControl<Date | null>(null, Validators.required),
    reason: new FormControl('', { nonNullable: true }),
  }, { validators: group => this.rules(group.value) });

  isWrong(name: 'staffId' | 'from' | 'to'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const v = this.form.getRawValue();
    this.send(this.service.addLeave({
      LeaveId: 0, StaffId: v.staffId!, Kind: v.kind, From: toDay(v.from!), To: toDay(v.to!), Reason: v.reason.trim(), Status: 'Requested'
    }), 'Leave request saved', () => {
      this.open.set(false);
      this.form.reset();
    });
  }

  decide(leave: IStaffLeave, status: LeaveStatus): void {
    const sent: ISaveStaffLeave = {
      LeaveId: leave.leaveId, StaffId: leave.staffId, Kind: leave.kind, From: leave.from, To: leave.to, Reason: leave.reason, Status: status
    };
    this.send(this.service.updateLeave(sent), `Leave ${status.toLowerCase()}`);
  }

  remove(leave: IStaffLeave, name: string): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete the ${leave.kind.toLowerCase()} of ${name}? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => confirmed && this.send(this.service.removeLeave(leave.leaveId), 'Leave deleted'));
  }

  private send(request: Observable<any>, done: string, then?: () => void): void {
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(done);
        then?.();
        this.list.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'This could not be saved')),
    });
  }

  private rules({ staffId, from, to }: { staffId?: number; from?: Date; to?: Date }) {
    if (!from || !to) {
      return null;
    }
    if (to < from) {
      return { order: true };
    }
    const other = this.list?.leaves().find(l => l.staffId === staffId && l.status !== 'Refused' && l.from <= toDay(to) && l.to >= toDay(from));
    return other ? { clash: other } : null;
  }
}

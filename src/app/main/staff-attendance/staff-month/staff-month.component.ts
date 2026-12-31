import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { LeaveList } from '../../../../services/staff/leave-list';
import { StaffAttendanceService } from '../../../../services/staff/staff-attendance.service';
import { DayState, monthRows } from '../../../../services/staff/staff-days';
import { StaffList } from '../../../../services/staff/staff-list';
import { IStaffMark } from '../../../dataModels/models/IStaffAttendance';

const letters: Record<DayState, string> = { 'Present': 'P', 'Half day': 'H', 'Absent': 'A', 'Leave': 'L', 'Not marked': '?', '': '' };

/** A month of everybody at a glance. The page around it provides the lists. */
@Component({
  selector: 'app-staff-month',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './staff-month.component.html',
  styleUrl: './staff-month.component.scss'
})
export class StaffMonthComponent implements OnInit, OnDestroy {
  readonly list = inject(StaffList);
  private readonly leaves = inject(LeaveList);
  private readonly service = inject(StaffAttendanceService);
  private readonly now = new Date();

  readonly letters = letters;
  readonly states = (Object.keys(letters) as DayState[]).filter(Boolean) as Exclude<DayState, ''>[];
  readonly month = signal(new Date(this.now.getFullYear(), this.now.getMonth(), 1));
  readonly isLatest = computed(() => toDay(this.month()).slice(0, 7) >= toDay(this.now).slice(0, 7));
  private readonly marks = signal<IStaffMark[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;
  readonly rows = computed(() => monthRows(this.list.staff(), this.month(), this.marks(), this.leaves.leaves(), this.now));

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  move(months: number): void {
    this.month.update(m => new Date(m.getFullYear(), m.getMonth() + months, 1));
    this.load();
  }

  load(): void {
    const month = this.month();
    // A slow answer for another month must not replace this one.
    this.request?.unsubscribe();
    this.marks.set([]);
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getMarks(toDay(month), toDay(new Date(month.getFullYear(), month.getMonth() + 1, 0))).subscribe({
      next: marks => {
        this.marks.set(marks.map(m => ({ ...m, date: dayOf(m.date) })));
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}

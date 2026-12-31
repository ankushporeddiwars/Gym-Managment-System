import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { catchError, concatMap, EMPTY, Observable, Subject, Subscription } from 'rxjs';
import { weekDayOf } from '../../../../services/classes/class-plan';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { addDays, fromDay } from '../../../../services/members/membership-dates';
import { LeaveList } from '../../../../services/staff/leave-list';
import { StaffAttendanceService } from '../../../../services/staff/staff-attendance.service';
import { lateBy, leaveOn, worksOn } from '../../../../services/staff/staff-days';
import { StaffList } from '../../../../services/staff/staff-list';
import { isEmployed, shiftsOn, shiftText } from '../../../../services/staff/staff-plan';
import { IStaffMark, MarkStatus, markStatuses } from '../../../dataModels/models/IStaffAttendance';

/** Marks who came on one day, and when. Everything is saved at once. The page around it provides the lists. */
@Component({
  selector: 'app-staff-day',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './staff-day.component.html',
  styleUrl: './staff-day.component.scss'
})
export class StaffDayComponent implements OnInit, OnDestroy {
  readonly list = inject(StaffList);
  private readonly leaves = inject(LeaveList);
  private readonly service = inject(StaffAttendanceService);
  private readonly toastr = inject(ToastrService);

  readonly statuses = markStatuses;
  readonly today = toDay(new Date());
  readonly day = signal(this.today);
  readonly marks = signal<IStaffMark[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;

  /** Those with a shift first. */
  readonly rows = computed(() => {
    const date = fromDay(this.day());
    const yesterday = toDay(addDays(new Date(), -1));
    return this.list.staff().filter(s => isEmployed(s, date)).map(staff => {
      const shifts = shiftsOn(staff, weekDayOf(date));
      const mark = this.marks().find(m => m.staffId === staff.staffId);
      const nightShift = shifts.some(s => s.end < s.start);
      return {
        staff, mark, works: worksOn(staff, date), shifts: shifts.map(shiftText).join(' and '),
        leave: leaveOn(staff.staffId, this.day(), this.leaves.leaves()),
        late: mark ? lateBy(staff, mark) : 0,
        // A night shift of yesterday ends today.
        canCheckOut: this.day() === this.today || (this.day() === yesterday && nightShift),
      };
    }).sort((a, b) => Number(b.works) - Number(a.works));
  });
  readonly summary = computed(() => {
    const count = (status: MarkStatus) => this.rows().filter(r => r.mark?.status === status).length;
    const open = this.rows().filter(r => r.works && !r.mark && !r.leave).length;
    return [
      `${count('Present') + count('Half day')} came`, `${count('Absent')} absent`,
      `${this.rows().filter(r => r.works && r.leave && !r.mark).length} on leave`, `${open} not marked`
    ].join(', ');
  });

  /** One after the other, so the last change of a person also arrives last. Goes on after the page is closed. */
  private readonly changes = new Subject<Observable<any>>();

  constructor() {
    this.changes.pipe(concatMap(change => change)).subscribe();
  }

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    this.changes.complete();
  }

  move(days: number): void {
    this.go(toDay(addDays(fromDay(this.day()), days)));
  }

  go(day: string): void {
    if (!day || day > this.today || day === this.day()) {
      return;
    }
    this.day.set(day);
    this.marks.set([]);
    this.load();
  }

  load(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getMarks(this.day(), this.day()).subscribe({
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

  /** The same status a second time takes the mark away. */
  choose(staffId: number, status: MarkStatus): void {
    const mark = this.markOf(staffId);
    if (mark?.status === status) {
      this.marks.update(all => all.filter(m => m !== mark));
      this.send(this.service.removeMark(staffId, mark.date));
    } else {
      this.save({ staffId, date: this.day(), checkIn: null, checkOut: null, ...mark, status, ...(status === 'Absent' ? { checkIn: null, checkOut: null } : {}) });
    }
  }

  checkIn(staffId: number): void {
    this.save({ staffId, date: this.day(), status: 'Present', checkIn: time(), checkOut: null });
  }

  setTime(staffId: number, field: 'checkIn' | 'checkOut', value = time()): void {
    const mark = this.markOf(staffId);
    if (mark && (mark[field] ?? '') !== value) {
      this.save({ ...mark, [field]: value || null });
    }
  }

  private markOf(staffId: number): IStaffMark | undefined {
    return this.marks().find(m => m.staffId === staffId);
  }

  private save(mark: IStaffMark): void {
    this.marks.update(all => [...all.filter(m => m.staffId !== mark.staffId), mark]);
    this.send(this.service.saveMark({
      StaffId: mark.staffId, Date: mark.date, Status: mark.status, CheckIn: mark.checkIn, CheckOut: mark.checkOut
    }));
  }

  private send(request: Observable<any>): void {
    this.changes.next(request.pipe(catchError(() => {
      this.toastr.error('The attendance could not be saved');
      // Show again what is really saved.
      this.load();
      return EMPTY;
    })));
  }
}

/** Now, as "18:05". */
const time = (): string => {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
};

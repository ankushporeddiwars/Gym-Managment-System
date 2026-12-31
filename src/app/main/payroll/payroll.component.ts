import { Component, computed, ElementRef, inject, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, forkJoin, Subscription } from 'rxjs';
import { dayOf, toDay } from '../../../services/members/member-status';
import { PtService } from '../../../services/personal-training/pt.service';
import { cutReasons, SalaryCount, salaryCount } from '../../../services/staff/payroll';
import { SalaryService } from '../../../services/staff/salary.service';
import { StaffAttendanceService } from '../../../services/staff/staff-attendance.service';
import { StaffService } from '../../../services/staff/staff.service';
import { ISalary } from '../../dataModels/models/ISalary';
import { IStaff } from '../../dataModels/models/IStaff';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { SalaryFormComponent } from './salary-form/salary-form.component';
import { problemText } from '../../../services/server-problem';

export interface PayrollRow {
  staffId: number;
  name: string;
  role: string;
  /** Null when the person was deleted after the salary was paid. */
  staff: IStaff | null;
  count: SalaryCount | null;
  reasons: string;
  paid: ISalary | undefined;
}

/** The salaries of one month: works them out from the attendance, and pays them. */
@Component({
  selector: 'app-payroll',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, SalaryFormComponent],
  templateUrl: './payroll.component.html',
  styleUrl: './payroll.component.scss'
})
export class PayrollComponent implements OnInit, OnDestroy {
  private readonly salaryService = inject(SalaryService);
  private readonly staffService = inject(StaffService);
  private readonly attendance = inject(StaffAttendanceService);
  private readonly training = inject(PtService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');
  private readonly now = new Date();

  /** Until the last week of a month, salaries are usually those of the month before. */
  readonly month = signal(new Date(this.now.getFullYear(), this.now.getMonth() - (this.now.getDate() < 25 ? 1 : 0), 1));
  readonly key = computed(() => toDay(this.month()).slice(0, 7));
  readonly isLatest = computed(() => this.key() >= toDay(this.now).slice(0, 7));
  readonly rows = signal<PayrollRow[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;

  /** Not paid yet, and there is something to pay. */
  readonly open = computed(() => this.rows().filter(r => !r.paid && r.count!.due > 0));
  readonly toPay = computed(() => this.open().reduce((sum, r) => sum + r.count!.due, 0));
  readonly paid = computed(() => this.rows().reduce((sum, r) => sum + (r.paid?.amount ?? 0), 0));

  readonly paying = signal<PayrollRow | null>(null);
  readonly busy = signal(false);

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  move(months: number): void {
    this.month.update(m => new Date(m.getFullYear(), m.getMonth() + months, 1));
    this.paying.set(null);
    this.rows.set([]);
    this.load();
  }

  load(): void {
    // A slow answer for another month must not replace this one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    const month = this.month();
    const lastDay = toDay(new Date(month.getFullYear(), month.getMonth() + 1, 0));
    this.request = forkJoin({
      salaries: this.salaryService.getSalaries(this.key()),
      staff: this.staffService.getStaff(),
      marks: this.attendance.getMarks(toDay(month), lastDay),
      leaves: this.attendance.getLeaves(),
      plans: this.training.getPlans(),
    }).subscribe({
      next: ({ salaries, staff, marks, leaves, plans }) => {
        const days = marks.map(m => ({ ...m, date: dayOf(m.date) }));
        const away = leaves.map(l => ({ ...l, from: dayOf(l.from), to: dayOf(l.to) }));
        const people = staff.map(s => ({ ...s, joinedOn: dayOf(s.joinedOn), leftOn: dayOf(s.leftOn) || null }));
        const rows = people
          .filter(s => salaries.some(p => p.staffId === s.staffId) || (s.joinedOn <= lastDay && (!s.leftOn || s.leftOn >= toDay(month))))
          .map((s): PayrollRow => {
            const count = salaryCount(s, month, days, away, plans, this.now);
            return { staffId: s.staffId, name: s.name, role: s.role, staff: s, count, reasons: cutReasons(count), paid: salaries.find(p => p.staffId === s.staffId) };
          });
        const deleted = salaries.filter(p => !people.some(s => s.staffId === p.staffId))
          .map((paid): PayrollRow => ({ staffId: paid.staffId, name: paid.staffName, role: paid.role, staff: null, count: null, reasons: '', paid }));
        this.rows.set([...rows, ...deleted].sort((a, b) => a.name.localeCompare(b.name)));
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  /** Neither a salary nor a pay for training sessions was entered. */
  isUnknown(row: PayrollRow): boolean {
    return !!row.staff && row.staff.salary === null && !row.staff.sessionPay;
  }

  pay(row: PayrollRow): void {
    // Closed first, so the form starts again with the other person.
    this.paying.set(null);
    setTimeout(() => {
      this.paying.set(row);
      setTimeout(() => {
        this.formBox()?.nativeElement.scrollIntoView?.({ block: 'start' });
        this.formBox()?.nativeElement.querySelector<HTMLElement>('#bonus')?.focus({ preventScroll: true });
      });
    });
  }

  saved(): void {
    this.paying.set(null);
    this.load();
  }

  undo(row: PayrollRow): void {
    const paid = row.paid!;
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Undo the salary payment of ${row.name}, ₹${paid.amount.toLocaleString('en-US')}? It is also removed from the expenses.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.salaryService.remove(paid.salaryId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Payment undone');
          this.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The payment could not be undone')),
      });
    });
  }
}

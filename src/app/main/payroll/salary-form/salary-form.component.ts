import { Component, computed, inject, input, output, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { SalaryService } from '../../../../services/staff/salary.service';
import { PaymentMethod, paymentMethods } from '../../../dataModels/models/IPayment';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import type { PayrollRow } from '../payroll.component';
import { problemText } from '../../../../services/server-problem';

const money = () => new FormControl<number | null>(null, [Validators.min(0), Validators.max(10_000_000), Validators.pattern(/^\d+(\.\d{1,2})?$/)]);

/** Shows how a salary is made up, and pays it. */
@Component({
  selector: 'app-salary-form',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './salary-form.component.html',
  styles: `
    ul { max-width: 34rem; margin: 0 0 1.2rem; padding: 0; list-style: none; }
    li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--gym-line); }
    li:last-child { border: 0; font-size: 1.2rem; font-weight: 700; }
    small { display: block; color: var(--gym-muted); }
  `
})
export class SalaryFormComponent {
  readonly row = input.required<PayrollRow>();
  /** "2026-12" */
  readonly month = input.required<string>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly service = inject(SalaryService);
  private readonly toastr = inject(ToastrService);

  readonly count = computed(() => this.row().count!);
  readonly methods = paymentMethods;
  readonly today = fromDay(toDay(new Date()));
  readonly busy = signal(false);
  readonly form = new FormGroup({
    bonus: money(),
    deduction: money(),
    paidOn: new FormControl<Date | null>(this.today, Validators.required),
    method: new FormControl<PaymentMethod>('Bank Transfer', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });

  isWrong(name: 'bonus' | 'deduction' | 'paidOn'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  /** Rounded to paise. */
  total(): number {
    const { bonus, deduction } = this.form.getRawValue();
    return Math.round((this.count().due + Number(bonus) - Number(deduction)) * 100) / 100;
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    if (this.form.invalid || this.total() <= 0) {
      this.form.markAllAsTouched();
      this.toastr.error(this.form.invalid ? 'Please correct the marked fields' : 'There is nothing to pay');
      return;
    }
    const v = this.form.getRawValue();
    const c = this.count();
    const row = this.row();
    this.busy.set(true);
    this.service.pay({
      StaffId: row.staffId, StaffName: row.name, Role: row.role, Month: this.month(), Monthly: c.monthly, WorkDays: c.workDays, CutDays: c.cutDays, Cut: c.cut,
      Sessions: c.sessions, SessionAmount: c.sessionAmount, Bonus: Number(v.bonus), Deduction: Number(v.deduction), Amount: this.total(),
      PaidOn: toDay(v.paidOn!), Method: v.method, Note: v.note.trim()
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`Salary of ${row.name} saved`);
        this.saved.emit();
      },
      error: problem => this.toastr.error(problemText(problem, 'The salary could not be saved')),
    });
  }
}

import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { ExpenseService } from '../../../../services/expenses/expense.service';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { expenseCategories, IExpense } from '../../../dataModels/models/IExpense';
import { PaymentMethod, paymentMethods } from '../../../dataModels/models/IPayment';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

/** Writes down an expense, changes one, or repeats one with today's date. */
@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './expense-form.component.html',
})
export class ExpenseFormComponent implements OnInit {
  /** The expense to change or to repeat. */
  readonly expense = input<IExpense | null>(null);
  readonly repeat = input(false);
  /** Names offered for "Paid to". */
  readonly names = input<string[]>([]);
  /** Gives the day of the expense. */
  readonly saved = output<string>();
  readonly closed = output<void>();

  private readonly service = inject(ExpenseService);
  private readonly toastr = inject(ToastrService);

  readonly categories = expenseCategories;
  readonly methods = paymentMethods;
  readonly today = fromDay(toDay(new Date()));
  readonly busy = signal(false);
  readonly form = new FormGroup({
    category: new FormControl('', { nonNullable: true, validators: Validators.required }),
    // Up to two decimals
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(10_000_000), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
    date: new FormControl<Date | null>(this.today, Validators.required),
    paidTo: new FormControl('', { nonNullable: true }),
    method: new FormControl<PaymentMethod>('Cash', { nonNullable: true }),
    billNo: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const old = this.expense();
    if (old) {
      this.form.patchValue({ ...old, date: fromDay(old.date) });
      if (this.repeat()) {
        // Another bill on another day
        this.form.patchValue({ date: this.today, billNo: '' });
      }
    }
  }

  isWrong(name: 'category' | 'amount' | 'date'): boolean {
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
    const value = this.form.getRawValue();
    const id = this.repeat() ? 0 : this.expense()?.expenseId ?? 0;
    const sent = {
      ExpenseId: id, Date: toDay(value.date!), Category: value.category, Amount: Number(value.amount), PaidTo: value.paidTo.trim(),
      Method: value.method, BillNo: value.billNo.trim(), Note: value.note.trim()
    };
    this.busy.set(true);
    (id ? this.service.update(sent) : this.service.add(sent)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success('Expense saved');
        this.saved.emit(sent.Date);
      },
      error: problem => this.toastr.error(problemText(problem, 'The expense could not be saved')),
    });
  }
}

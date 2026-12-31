import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { MessageOffer } from '../../../services/messages/message-offer';
import { MemberList } from '../../../services/members/member-list';
import { initialsOf, dayOf, matchesText, toDay } from '../../../services/members/member-status';
import { toDateOnly } from '../../../services/members/membership-dates';
import { PaymentService } from '../../../services/payment/payment.service';
import { PaymentMethod, paymentMethods } from '../../dataModels/models/IPayment';
import { IUsers } from '../../dataModels/models/IUser';
import { dayMonthDates } from '../shared/day-month-date-adapter';
import { problemText } from '../../../services/server-problem';

@Component({
  selector: 'app-pending-fees',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule,
    MatInputModule, CurrencyPipe, DatePipe],
  providers: [MemberList, dayMonthDates],
  templateUrl: './pending-fees.component.html',
  styleUrl: './pending-fees.component.scss'
})
export class PendingFeesComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly paymentService = inject(PaymentService);
  private readonly toastr = inject(ToastrService);
  private readonly messageOffer = inject(MessageOffer);
  private readonly router = inject(Router);

  readonly methods = paymentMethods;
  readonly today = new Date();
  readonly dayOf = dayOf;
  readonly initialsOf = initialsOf;

  readonly search = signal('');
  /** Members who owe something, the earliest due date first. */
  readonly owing = computed(() => {
    const text = this.search().trim();
    return this.list.members()
      .filter(m => (m.remainingAmount ?? 0) > 0 && (!text || matchesText(m, text)))
      .sort((a, b) => dayOf(a.remaingAmtPayDate).localeCompare(dayOf(b.remaingAmtPayDate)));
  });
  readonly total = computed(() => this.owing().reduce((sum, m) => sum + m.remainingAmount!, 0));

  /** The member paying now. */
  readonly member = signal<IUsers | null>(null);
  readonly busy = signal(false);
  readonly form = new FormGroup({
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    method: new FormControl<PaymentMethod>('Cash', { nonNullable: true }),
    date: new FormControl<Date | null>(null, Validators.required),
    payDate: new FormControl<Date | null>(null),
    note: new FormControl('', { nonNullable: true }),
  }, { validators: () => this.rules() });
  private readonly amount = toSignal(this.form.valueChanges.pipe(map(() => Number(this.form.getRawValue().amount))),
    { initialValue: 0 });
  readonly left = computed(() => Math.max(0, (this.member()?.remainingAmount ?? 0) - this.amount()));

  ngOnInit(): void {
    this.list.load();
  }

  isOverdue(member: IUsers): boolean {
    const due = dayOf(member.remaingAmtPayDate);
    return !!due && due < toDay(new Date());
  }

  isWrong(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  choose(member: IUsers): void {
    this.member.set(member);
    this.form.reset({ amount: member.remainingAmount, date: new Date() });
  }

  collect(): void {
    const member = this.member();
    if (!member || this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const value = this.form.getRawValue();
    this.busy.set(true);
    this.paymentService.collect({
      UserId: member.userId,
      Amount: Number(value.amount),
      Method: value.method,
      Date: toDateOnly(value.date)!,
      Note: value.note.trim(),
      RemaingAmtPayDate: this.left() > 0 ? toDateOnly(value.payDate) : null,
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: payment => {
        this.toastr.success('Payment saved');
        this.router.navigate(['/main/printReceipt', payment.id]);
        this.messageOffer.show('Payment', m => m.userId === member.userId);
      },
      error: problem => this.toastr.error(problemText(problem, 'The payment could not be saved')),
    });
  }

  /** Rules that compare fields with each other or with what the member owes. */
  private rules(): ValidationErrors | null {
    const owed = this.member?.()?.remainingAmount;
    if (!this.form || !owed) {
      return null;
    }
    const { amount, payDate } = this.form.getRawValue();
    if (Number(amount) > owed) {
      return { tooMuch: true };
    }
    return Number(amount) < owed && !payDate ? { payDateMissing: true } : null;
  }
}

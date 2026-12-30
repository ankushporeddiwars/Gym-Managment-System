import { Component, computed, inject, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { map } from 'rxjs';
import { matchesPayment, PaymentList } from '../../../services/payment/payment-list';
import { dayOf, toDay } from '../../../services/members/member-status';
import { PaymentMethod, paymentMethods } from '../../dataModels/models/IPayment';
import { PaymentTableComponent } from '../shared/payment-table/payment-table.component';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, PaymentTableComponent, RouterLink, CurrencyPipe],
  providers: [PaymentList],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss'
})
export class PaymentsComponent implements OnInit {
  readonly list = inject(PaymentList);
  readonly methods = paymentMethods;

  readonly form = new FormGroup({
    text: new FormControl('', { nonNullable: true }),
    method: new FormControl<PaymentMethod | ''>('', { nonNullable: true }),
    /** Days as "2026-12-31". */
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });
  private readonly filters = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() });

  readonly shown = computed(() => {
    const { text, method, from, to } = this.filters();
    return this.list.payments().filter(p => {
      const day = dayOf(p.date);
      return (!text.trim() || matchesPayment(p, text))
        && (!method || p.method === method)
        && (!from || day >= from)
        && (!to || day <= to);
    });
  });
  readonly total = computed(() => this.shown().reduce((sum, p) => sum + p.amount, 0));
  /** Total of each method in use, to check the cash drawer and the bank. */
  readonly byMethod = computed(() => paymentMethods
    .map(method => ({ method, amount: this.shown().filter(p => p.method === method).reduce((sum, p) => sum + p.amount, 0) }))
    .filter(item => item.amount));

  ngOnInit(): void {
    this.list.load();
  }

  showToday(): void {
    const today = toDay(new Date());
    this.form.patchValue({ from: today, to: today });
  }

  showMonth(): void {
    const now = new Date();
    this.form.patchValue({
      from: toDay(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: toDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    });
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  customCollection, monthlyCollection, monthName, monthSoFar, paymentYears, yearlyCollection
} from '../../../../services/dashboard/collection';
import { toDay } from '../../../../services/members/member-status';
import { addDays } from '../../../../services/members/membership-dates';
import { PaymentList } from '../../../../services/payment/payment-list';
import { BarbellChartComponent } from '../../shared/barbell-chart/barbell-chart.component';

/** Money received per month, per year or between two days. The dashboard provides and loads the payments. */
@Component({
  selector: 'app-collection-panel',
  standalone: true,
  imports: [CurrencyPipe, BarbellChartComponent],
  templateUrl: './collection-panel.component.html',
  styleUrl: './collection-panel.component.scss'
})
export class CollectionPanelComponent {
  readonly paymentList = inject(PaymentList);
  private readonly now = new Date();
  private readonly today = toDay(this.now);

  readonly periods = ['monthly', 'yearly', 'custom'] as const;
  readonly abs = Math.abs;
  readonly period = signal<'monthly' | 'yearly' | 'custom'>('monthly');
  readonly year = signal(this.now.getFullYear());
  readonly from = signal(toDay(addDays(this.now, -29)));
  readonly to = signal(this.today);
  readonly years = computed(() => paymentYears(this.paymentList.payments()));
  readonly month = computed(() => monthSoFar(this.paymentList.payments(), this.now));
  readonly collection = computed(() => {
    const payments = this.paymentList.payments();
    switch (this.period()) {
      case 'monthly': return monthlyCollection(payments, this.year());
      case 'yearly': return yearlyCollection(payments);
      case 'custom': return customCollection(payments, this.from(), this.to());
    }
  });
  readonly collected = computed(() => this.collection().reduce((sum, item) => sum + item.value, 0));
  readonly caption = computed(() => ({
    monthly: `Collected in ${this.year()}`,
    yearly: 'Collected in all years',
    custom: 'Collected in the chosen days',
  })[this.period()]);
  readonly showsThisYear = computed(() => this.period() === 'monthly' && this.year() === this.now.getFullYear());
  /** The month, year or day that is still running. */
  readonly current = computed(() => {
    switch (this.period()) {
      case 'monthly': return monthName(this.now);
      case 'yearly': return String(this.now.getFullYear());
      case 'custom': return this.to() < this.today ? '' : this.collection().at(-1)?.name ?? '';
    }
  });
  readonly best = computed(() => this.collection().reduce((best, item) => item.value > best.value ? item : best));

  showLastDays(days: number): void {
    this.from.set(toDay(addDays(this.now, 1 - days)));
    this.to.set(this.today);
  }
}

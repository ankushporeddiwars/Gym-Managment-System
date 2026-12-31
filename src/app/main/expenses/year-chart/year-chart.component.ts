import { Component, computed, input, model } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MonthTotal } from '../../../../services/expenses/expense-figures';

/** What was spent in each month of a year. Choosing a month a second time shows the whole year again. */
@Component({
  selector: 'app-year-chart',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="chart" role="group" aria-label="Expenses of each month. Choose a month to see only that one.">
      @for (item of months(); track item.month) {
      <button type="button" [disabled]="item.future" [class.faded]="chosen() && chosen() !== item.month" [attr.aria-pressed]="chosen() === item.month"
        [attr.aria-label]="(item.month + '-01' | date:'MMMM') + ': ' + (item.amount | currency:'INR':'symbol':'1.0-0')"
        (click)="chosen.set(chosen() === item.month ? null : item.month)">
        <span class="area"><span class="column" [style.height.%]="item.amount / largest() * 100"></span></span>
        <span class="name">{{ item.month + '-01' | date:'MMM' }}</span>
        <span class="tip">{{ item.month + '-01' | date:'MMM' }}: <b>{{ item.amount | currency:'INR':'symbol':'1.0-0' }}</b></span>
      </button>
      }
    </div>
  `,
  styleUrl: './year-chart.component.scss'
})
export class YearChartComponent {
  readonly months = input.required<MonthTotal[]>();
  /** "2026-12", or null for the whole year. */
  readonly chosen = model<string | null>(null);

  readonly largest = computed(() => Math.max(1, ...this.months().map(m => m.amount)));
}

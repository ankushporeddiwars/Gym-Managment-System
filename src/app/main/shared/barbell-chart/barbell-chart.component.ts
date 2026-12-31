import { Component, computed, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ChartItem } from '../../../../services/dashboard/collection';

/** Amounts in rupees as plates on a barbell: the taller the plate, the more money. The same numbers are in a table below. */
@Component({
  selector: 'app-barbell-chart',
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './barbell-chart.component.html',
  styleUrl: './barbell-chart.component.scss'
})
export class BarbellChartComponent {
  readonly items = input.required<ChartItem[]>();
  /** What the chart shows, for screen readers and the table. */
  readonly caption = input.required<string>();
  /** Name of the period that is still running: its plate is white. */
  readonly current = input('');

  readonly largest = computed(() => Math.max(1, ...this.items().map(item => item.value)));
  /** With many columns only the largest and the current amount are written out. */
  readonly crowded = computed(() => this.items().length > 12);
  /** Every how many columns a label fits. */
  readonly labelStep = computed(() => {
    const longest = Math.max(0, ...this.items().map(item => item.label.length));
    return Math.ceil(this.items().length / (longest <= 4 ? 12 : 6));
  });
  readonly short = shortRupees;

  isKey(item: ChartItem): boolean {
    return item.name === this.current() || item === this.items().find(i => i.value === this.largest());
  }
}

/** 2500 → ₹2.5k, 250000 → ₹2.5L, 10000000 → ₹1Cr */
export function shortRupees(value: number): string {
  const [size, unit] = value >= 1e7 ? [1e7, 'Cr'] : value >= 1e5 ? [1e5, 'L'] : value >= 1e3 ? [1e3, 'k'] : [1, ''];
  return `₹${Number((value / size).toFixed(1))}${unit}`;
}

import { Component, computed, input, model } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DayVisits } from '../../../../services/attendance/attendance-figures';

/** The visits of a month, one column a day. Choosing a day a second time shows the month again. */
@Component({
  selector: 'app-visit-chart',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="chart" role="group" aria-label="Visits on each day. Choose a day to see who came.">
      @for (item of days(); track item.day) {
      <button type="button" [disabled]="item.future" [class.faded]="chosen() && chosen() !== item.day" [attr.aria-pressed]="chosen() === item.day"
        [attr.aria-label]="(item.day | date:'EEEE d MMMM') + ': ' + item.visits + (item.visits === 1 ? ' visit' : ' visits')"
        (click)="chosen.set(chosen() === item.day ? null : item.day)">
        <span class="area">
          <span class="column" [style.height.%]="item.visits / largest() * 100">
            @if (item.day === chosen() || (!chosen() && item === busiest())) { <b>{{ item.visits }}</b> }
          </span>
        </span>
        <span class="day">{{ item.day | date:'d' }}</span>
        <span class="tip">{{ item.day | date:'EEE d' }}: <b>{{ item.visits }}</b></span>
      </button>
      }
    </div>
  `,
  styleUrl: './visit-chart.component.scss'
})
export class VisitChartComponent {
  readonly days = input.required<DayVisits[]>();
  readonly chosen = model<string | null>(null);

  readonly largest = computed(() => Math.max(1, ...this.days().map(d => d.visits)));
  readonly busiest = computed(() => this.days().find(d => d.visits === this.largest()));
}

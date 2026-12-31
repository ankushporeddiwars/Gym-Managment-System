import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Series, ticksFor } from '../../../../services/measurements/body-progress';
import { fromDay } from '../../../../services/members/membership-dates';

/** One kind of measurement as a line over time. The table on the page has the same numbers. */
@Component({
  selector: 'app-progress-chart',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="chart" role="img" [attr.aria-label]="label()">
      @for (tick of ticks(); track tick) { <span class="tick" [style.bottom.%]="up(tick)"><i>{{ tick }}</i></span> }
      <div class="plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline [attr.points]="line()" /></svg>
        @for (dot of dots(); track dot.day) {
        <div class="strip" [style.left.%]="dot.from" [style.width.%]="dot.to - dot.from">
          <span class="dot" [style.left.%]="dot.at" [style.bottom.%]="dot.y">
            @if ($first || $last) { <b>{{ dot.value }}</b> }
            <span class="tip" [class.right]="dot.x > 60" [class.left]="dot.x < 40"><b>{{ dot.value }} {{ series().unit }}</b> {{ dot.day | date:'d MMM yyyy' }}</span>
          </span>
        </div>
        }
      </div>
    </div>
    <div class="days">
      @if (series().points.length > 1) { <span>{{ series().points[0].day | date:'d MMM yyyy' }}</span> }
      <span>{{ series().points.at(-1)!.day | date:'d MMM yyyy' }}</span>
    </div>
  `,
  styleUrl: './progress-chart.component.scss'
})
export class ProgressChartComponent {
  readonly series = input.required<Series>();

  readonly ticks = computed(() => ticksFor(this.series().points.map(p => p.value)));
  readonly dots = computed(() => {
    const points = this.series().points;
    const times = points.map(p => fromDay(p.day).getTime());
    const [start, end] = [times[0], times[times.length - 1]];
    const xs = times.map(time => end > start ? (time - start) / (end - start) * 100 : 50);
    return points.map((point, i) => {
      // Each point reacts to the pointer halfway to its neighbours, over the whole height.
      const from = i ? (xs[i - 1] + xs[i]) / 2 : 0;
      const to = i < xs.length - 1 ? (xs[i] + xs[i + 1]) / 2 : 100;
      return { ...point, x: xs[i], y: this.up(point.value), from, to, at: (xs[i] - from) / (to - from) * 100 };
    });
  });
  readonly line = computed(() => this.dots().map(dot => `${dot.x},${100 - dot.y}`).join(' '));
  readonly label = computed(() => {
    const { name, unit, points, latest } = this.series();
    return points.length > 1 ? `${name}: from ${points[0].value} to ${latest} ${unit}, measured ${points.length} times` : `${name}: ${latest} ${unit}`;
  });

  /** How far up a value is, in percent. */
  up(value: number): number {
    const ticks = this.ticks();
    return (value - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]) * 100;
  }
}

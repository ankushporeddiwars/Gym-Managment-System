import { Component, signal } from '@angular/core';
import { SaleCounterComponent } from './sale-counter/sale-counter.component';
import { SalesDayComponent } from './sales-day/sales-day.component';

/** Sells products at the front desk, and shows what was sold on a day. */
@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [SaleCounterComponent, SalesDayComponent],
  template: `
    <div class="headerTitle">Sales Counter</div>
    <fieldset class="choices">
      <legend class="visually-hidden">Show</legend>
      <label><input type="radio" name="part" [checked]="part() === 'Sell'" (change)="part.set('Sell')"><span>Sell</span></label>
      <label><input type="radio" name="part" [checked]="part() === 'Day'" (change)="part.set('Day')"><span>Sales of a day</span></label>
    </fieldset>
    <!-- Only hidden, so a look at the sales does not empty the basket. -->
    <div [hidden]="part() !== 'Sell'"><app-sale-counter /></div>
    @if (part() === 'Day') { <app-sales-day /> }
  `,
  styles: `.choices { margin-bottom: 1.2rem; }`
})
export class SalesComponent {
  readonly part = signal<'Sell' | 'Day'>('Sell');
}

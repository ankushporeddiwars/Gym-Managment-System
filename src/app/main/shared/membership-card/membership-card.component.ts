import { Component, input } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { gymSettings } from '../../../../config/gym-settings';

/** The membership as a card that fills in while the form beside it is typed. */
@Component({
  selector: 'app-membership-card',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="card">
      <span class="gym">{{ gym }}</span>
      <strong class="name" [class.blank]="!name().trim()">{{ name().trim() || 'Member name' }}</strong>
      <span class="package">{{ package() || 'No package chosen' }}</span>
      <dl>
        <div><dt>From</dt><dd>{{ (start() | date:'dd/MM/yyyy') || '–' }}</dd></div>
        <div><dt>To</dt><dd>{{ (end() | date:'dd/MM/yyyy') || '–' }}</dd></div>
      </dl>
    </div>
    <dl class="bill">
      <div><dt>Total</dt><dd>{{ total() | currency:'INR':'symbol':'1.0-2' }}</dd></div>
      <div><dt>Pending</dt><dd>{{ pending() | currency:'INR':'symbol':'1.0-2' }}</dd></div>
      <div class="now"><dt>Pay now</dt><dd>{{ paid() | currency:'INR':'symbol':'1.0-2' }}</dd></div>
    </dl>
  `,
  styleUrl: './membership-card.component.scss'
})
export class MembershipCardComponent {
  readonly name = input('');
  readonly package = input('');
  readonly start = input<Date | null>(null);
  readonly end = input<Date | null>(null);
  readonly total = input(0);
  readonly pending = input(0);
  readonly paid = input(0);
  readonly gym = gymSettings.name;
}

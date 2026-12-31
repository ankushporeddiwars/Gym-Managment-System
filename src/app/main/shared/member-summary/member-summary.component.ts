import { Component, computed, input } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { IPackage } from '../../../dataModels/models/IPackage';
import { IUsers } from '../../../dataModels/models/IUser';
import { dayOf, initialsOf, memberStatus, statusBadge } from '../../../../services/members/member-status';

/** The current membership of one member, shown above the form that changes it. */
@Component({
  selector: 'app-member-summary',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <section class="sheet">
      <div class="who" [attr.data-initials]="initials()">
        <div><b>{{ member().firstName }} {{ member().lastName }}</b><small>ID {{ member().userId }}, {{ member().contactNumber }}</small></div>
      </div>
      <dl>
        <div><dt>Status</dt><dd><span class="badge {{ badge[status()] }}">{{ status() }}</span></dd></div>
        <div><dt>Package</dt><dd>{{ packageName() }}</dd></div>
        <div><dt>Ends on</dt><dd>{{ dayOf(member().endDate) | date:'dd/MM/yyyy' }}</dd></div>
        <div><dt>Pending fees</dt><dd>{{ member().remainingAmount ?? 0 | currency:'INR':'symbol':'1.0-2' }}</dd></div>
      </dl>
    </section>
  `,
  styles: `
    .sheet { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 2.5rem; }
    .who { display: flex; align-items: center; }
    .who::before { width: 3.4rem; height: 3.4rem; font-size: 1.2rem; }
    b { font-size: 1.3rem; }
    small { display: block; color: var(--gym-muted); font-size: 0.95rem; }
    dl { display: flex; flex-wrap: wrap; gap: 0.8rem 2.2rem; margin: 0; }
    dt { color: var(--gym-muted); font-size: 0.9rem; font-weight: 500; }
    dd { margin: 0; font-weight: 700; }
  `
})
export class MemberSummaryComponent {
  readonly member = input.required<IUsers>();
  readonly packages = input<IPackage[]>([]);

  readonly status = computed(() => memberStatus(this.member()));
  readonly packageName = computed(() => this.packages().find(p => p.id === this.member().packageId)?.package ?? '–');
  readonly initials = computed(() => initialsOf(this.member()));
  readonly dayOf = dayOf;
  readonly badge = statusBadge;
}

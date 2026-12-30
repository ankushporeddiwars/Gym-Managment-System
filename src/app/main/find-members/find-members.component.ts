import { Component, computed, inject, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { map } from 'rxjs';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, matchesText, MemberStatus, memberStatus, memberStatuses } from '../../../services/members/member-status';
import { MemberTableComponent } from '../shared/member-table/member-table.component';

@Component({
  selector: 'app-find-members',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, MemberTableComponent],
  providers: [MemberList],
  templateUrl: './find-members.component.html',
  styleUrl: './find-members.component.scss'
})
export class FindMembersComponent implements OnInit {
  readonly list = inject(MemberList);
  readonly statuses = memberStatuses;

  readonly form = new FormGroup({
    text: new FormControl('', { nonNullable: true }),
    status: new FormControl<MemberStatus | ''>('', { nonNullable: true }),
    packageId: new FormControl<number | null>(null),
    /** Membership end date, as "2026-12-31". */
    endFrom: new FormControl('', { nonNullable: true }),
    endTo: new FormControl('', { nonNullable: true }),
    pendingOnly: new FormControl(false, { nonNullable: true }),
  });

  private readonly filters = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() });

  /** Nothing is listed until at least one filter is used. */
  readonly searching = computed(() => {
    const f = this.filters();
    return !!(f.text.trim() || f.status || f.packageId !== null || f.endFrom || f.endTo || f.pendingOnly);
  });

  readonly found = computed(() => {
    if (!this.searching()) {
      return [];
    }
    const f = this.filters();
    const text = f.text.trim();
    return this.list.members().filter(m => {
      const end = dayOf(m.endDate);
      return (!text || matchesText(m, text))
        && (!f.status || memberStatus(m) === f.status)
        && (f.packageId === null || m.packageId === f.packageId)
        && (!f.endFrom || end >= f.endFrom)
        && (!f.endTo || end <= f.endTo)
        && (!f.pendingOnly || (m.remainingAmount ?? 0) > 0);
    });
  });

  ngOnInit(): void {
    this.list.load();
  }
}

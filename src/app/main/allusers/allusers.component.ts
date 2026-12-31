import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MemberList } from '../../../services/members/member-list';
import { matchesText, MemberStatus, memberStatus, memberStatuses } from '../../../services/members/member-status';
import { countByStatus } from '../../../services/dashboard/member-figures';
import { MemberTableComponent } from '../shared/member-table/member-table.component';

@Component({
  selector: 'app-allusers',
  standalone: true,
  imports: [MatCardModule, MemberTableComponent],
  providers: [MemberList],
  templateUrl: './allusers.component.html',
  styleUrl: './allusers.component.scss'
})
export class AllusersComponent implements OnInit {
  readonly list = inject(MemberList);
  readonly search = signal('');
  readonly statuses = memberStatuses;
  readonly status = signal<MemberStatus | null>(null);
  readonly counts = computed(() => countByStatus(this.list.members()));
  readonly shown = computed(() => {
    const text = this.search().trim();
    const status = this.status();
    return this.list.members().filter(m => (!text || matchesText(m, text)) && (!status || memberStatus(m) === status));
  });

  ngOnInit(): void {
    this.list.load();
  }
}

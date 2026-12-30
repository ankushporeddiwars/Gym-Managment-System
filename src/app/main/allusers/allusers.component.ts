import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MemberList } from '../../../services/members/member-list';
import { matchesText } from '../../../services/members/member-status';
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
  readonly shown = computed(() => {
    const text = this.search().trim();
    return text ? this.list.members().filter(m => matchesText(m, text)) : this.list.members();
  });

  ngOnInit(): void {
    this.list.load();
  }
}

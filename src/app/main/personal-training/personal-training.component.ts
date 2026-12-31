import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, memberStatus } from '../../../services/members/member-status';
import { PtList } from '../../../services/personal-training/pt-list';
import { countSessions, dueSessions, isRunning, nextSession, planBadge, planStatus } from '../../../services/personal-training/pt-plan';
import { IUsers } from '../../dataModels/models/IUser';
import { MemberPickerComponent } from '../shared/member-picker/member-picker.component';
import { MemberSummaryComponent } from '../shared/member-summary/member-summary.component';
import { PlanFormComponent } from './plan-form/plan-form.component';
import { SessionListComponent } from './session-list/session-list.component';

/** Today's training sessions, and every member who has a trainer. */
@Component({
  selector: 'app-personal-training',
  standalone: true,
  imports: [DatePipe, RouterLink, MemberPickerComponent, MemberSummaryComponent, PlanFormComponent, SessionListComponent],
  providers: [PtList, MemberList],
  templateUrl: './personal-training.component.html',
  styleUrl: './personal-training.component.scss'
})
export class PersonalTrainingComponent implements OnInit {
  readonly list = inject(PtList);
  readonly members = inject(MemberList);
  private readonly router = inject(Router);

  readonly badge = planBadge;
  readonly dayOf = dayOf;

  readonly due = computed(() => dueSessions(this.list.plans()));

  // Assigning a trainer: first the member, then the rest
  readonly adding = signal(false);
  readonly member = signal<IUsers | null>(null);
  readonly inactive = computed(() => !!this.member() && !['Active', 'Expiring soon'].includes(memberStatus(this.member()!)));
  /** The member already has sessions left. */
  readonly known = computed(() => this.list.plans().find(p => p.userId === this.member()?.userId && isRunning(p)));

  // The table
  readonly search = signal('');
  readonly onlyRunning = signal(true);
  private readonly rows = computed(() => this.list.plans()
    .map(plan => ({ plan, ...countSessions(plan), status: planStatus(plan), next: nextSession(plan), running: isRunning(plan) }))
    // Those with the fewest sessions left come first: they need new ones soon.
    .sort((a, b) => Number(b.running) - Number(a.running) || a.left - b.left || a.plan.memberName.localeCompare(b.plan.memberName)));
  readonly running = computed(() => this.rows().filter(r => r.running).length);
  readonly shown = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    return this.rows().filter(r => (r.running || !this.onlyRunning())
      && words.every(word => `${r.plan.memberName} ${r.plan.trainer}`.toLowerCase().includes(word)));
  });

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  close(): void {
    this.adding.set(false);
    this.member.set(null);
  }

  saved(planId?: number): void {
    if (planId) {
      this.router.navigate(['/main/ptSessions', planId]); // to plan the first session
    } else {
      this.close();
      this.list.load();
    }
  }
}

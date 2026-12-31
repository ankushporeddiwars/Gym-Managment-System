import { Component, input, output, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AssignProblem } from '../../../../services/members/assign-plan';
import { dayOf } from '../../../../services/members/member-status';
import { IUsers } from '../../../dataModels/models/IUser';
import { MemberPickerComponent } from '../member-picker/member-picker.component';

export interface Follower {
  assignmentId: number;
  memberName: string;
  startDate: string;
  /** WhatsApp chat with the plan, or null without a phone number. */
  link: string | null;
}

/** The members who follow a workout or diet plan, and a search to give it to one more. */
@Component({
  selector: 'app-plan-members',
  standalone: true,
  imports: [DatePipe, MemberPickerComponent],
  template: `
    <h2>Members with this plan ({{ followers().length }})</h2>
    @if (failed()) {
    <p class="msg">Members could not be loaded. <button type="button" class="btn btn-primary btn-sm" (click)="retry.emit()">Try again</button></p>
    } @else {
    <app-member-picker label="Give it to a member" [members]="members()" [loading]="loading()" (chosen)="choose($event)" />
    }
    <div role="alert">
      @if (refused(); as r) {
      <p class="msg refused">{{ r.problem.text }}</p>
      @if (r.problem.button) { <button type="button" class="btn btn-secondary btn-sm mb-3" [disabled]="busy()" (click)="assigned.emit(r.member)">{{ r.problem.button }}</button> }
      }
    </div>
    <ul>
      @for (row of followers(); track row.assignmentId) {
      <li>
        <div><b>{{ row.memberName }}</b><small>since {{ dayOf(row.startDate) | date:'dd/MM/yyyy' }}</small></div>
        @if (row.link) { <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" [href]="row.link" [attr.aria-label]="'Send the plan to ' + row.memberName + ' on WhatsApp'">WhatsApp</a> }
        <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" [attr.aria-label]="'Take the plan away from ' + row.memberName" (click)="removed.emit(row)">Remove</button>
      </li>
      }
    </ul>
  `,
  styles: `
    h2 { margin: 0 0 1rem; font: 700 1.25rem/1.2 var(--gym-font); }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; padding: 0.7rem 0; }
    li + li { border-top: 1px solid var(--gym-line); }
    li > div { flex: 1 1 9rem; overflow-wrap: anywhere; }
    small { display: block; color: var(--gym-muted); font-size: 0.92rem; }
    .refused { margin-bottom: 0.5rem; color: var(--gym-red); }
  `
})
export class PlanMembersComponent {
  readonly members = input.required<IUsers[]>();
  readonly followers = input.required<Follower[]>();
  /** Says why a member cannot simply get the plan. */
  readonly problemOf = input.required<(member: IUsers) => AssignProblem | null>();
  readonly loading = input(false);
  readonly failed = input(false);
  readonly busy = input(false);
  readonly assigned = output<IUsers>();
  readonly removed = output<Follower>();
  readonly retry = output<void>();

  private readonly picker = viewChild(MemberPickerComponent);
  readonly dayOf = dayOf;
  readonly refused = signal<{ member: IUsers; problem: AssignProblem } | null>(null);

  choose(member: IUsers): void {
    const problem = this.problemOf()(member);
    this.refused.set(problem && { member, problem });
    if (!problem) {
      this.assigned.emit(member);
    }
  }

  /** The plan was given: ready for the next member. */
  reset(): void {
    this.refused.set(null);
    this.picker()?.reset();
  }
}

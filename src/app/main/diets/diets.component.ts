import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { DietList } from '../../../services/diets/diet-list';
import { dayTotals, dietMessage } from '../../../services/diets/diet-plan';
import { DietService } from '../../../services/diets/diet.service';
import { MemberList } from '../../../services/members/member-list';
import { dayOf } from '../../../services/members/member-status';
import { foodTypes, IDietAssignment } from '../../dataModels/models/IDiet';
import { problemText } from '../../../services/server-problem';

/** The diet plans, and the members who follow one. */
@Component({
  selector: 'app-diets',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  providers: [DietList, MemberList],
  templateUrl: './diets.component.html',
  styleUrl: './diets.component.scss'
})
export class DietsComponent implements OnInit {
  readonly list = inject(DietList);
  readonly members = inject(MemberList);
  private readonly service = inject(DietService);
  private readonly toastr = inject(ToastrService);

  readonly dayOf = dayOf;
  readonly showMembers = signal(false);
  readonly busy = signal(false);

  // Plans
  readonly foodType = signal<string | null>(null);
  /** Only the kinds of food for which there is a plan. */
  readonly foodTypes = computed(() => foodTypes.filter(type => this.list.diets().some(d => d.foodType === type)));
  readonly plans = computed(() => this.list.diets()
    .filter(plan => !this.foodType() || plan.foodType === this.foodType())
    .map(plan => ({ ...plan, totals: dayTotals(plan), members: this.list.assignments().filter(a => a.dietId === plan.dietId).length })));

  // Members
  readonly search = signal('');
  readonly followers = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    return this.list.assignments()
      .map(assignment => {
        const plan = this.list.diets().find(d => d.dietId === assignment.dietId);
        const member = this.members.members().find(m => m.userId === assignment.userId);
        return { assignment, plan, link: member && plan ? dietMessage(member, plan) : null };
      })
      .filter(row => words.every(word => `${row.assignment.memberName} ${row.plan?.name}`.toLowerCase().includes(word)));
  });

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  unassign(assignment: IDietAssignment): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.service.unassign(assignment.assignmentId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.list.assignments.update(all => all.filter(a => a.assignmentId !== assignment.assignmentId));
        this.toastr.success(`${assignment.memberName} no longer has a diet plan`);
      },
      error: problem => this.toastr.error(problemText(problem, 'The plan could not be removed')),
    });
  }
}

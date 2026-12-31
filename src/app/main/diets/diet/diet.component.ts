import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { DietList } from '../../../../services/diets/diet-list';
import { dayTotals, dietMessage, totalsOf } from '../../../../services/diets/diet-plan';
import { DietService } from '../../../../services/diets/diet.service';
import { assignProblem } from '../../../../services/members/assign-plan';
import { MemberList } from '../../../../services/members/member-list';
import { toDay } from '../../../../services/members/member-status';
import { IUsers } from '../../../dataModels/models/IUser';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { Follower, PlanMembersComponent } from '../../shared/plan-members/plan-members.component';
import { problemText } from '../../../../services/server-problem';

/** One diet plan: its meals, and the members who follow it. */
@Component({
  selector: 'app-diet',
  standalone: true,
  imports: [DecimalPipe, RouterLink, PlanMembersComponent],
  providers: [DietList, MemberList],
  templateUrl: './diet.component.html',
  styleUrl: './diet.component.scss'
})
export class DietComponent implements OnInit {
  readonly list = inject(DietList);
  readonly members = inject(MemberList);
  private readonly service = inject(DietService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly planMembers = viewChild(PlanMembersComponent);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('dietId')))));

  readonly plan = computed(() => this.list.diets().find(d => d.dietId === this.id()));
  readonly totals = computed(() => dayTotals(this.plan()!));
  readonly meals = computed(() => this.plan()!.meals.map(meal => ({ ...meal, totals: totalsOf(meal.items) })));
  readonly followers = computed<Follower[]>(() => this.list.assignments().filter(a => a.dietId === this.id()).map(a => {
    const member = this.members.members().find(m => m.userId === a.userId);
    return { ...a, link: member ? dietMessage(member, this.plan()!) : null };
  }));
  readonly busy = signal(false);

  readonly problemOf = (member: IUsers) => {
    const current = this.list.assignments().find(a => a.userId === member.userId);
    const diet = this.list.diets().find(d => d.dietId === current?.dietId);
    return assignProblem(member, this.plan()!.dietId, diet && { id: diet.dietId, name: diet.name });
  };

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  assign(member: IUsers): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.service.assign({ DietId: this.plan()!.dietId, UserId: member.userId, StartDate: toDay(new Date()) })
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${member.firstName} has this plan now`);
          this.planMembers()?.reset();
          this.list.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The plan could not be assigned')),
      });
  }

  unassign(follower: Follower): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.service.unassign(follower.assignmentId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.list.assignments.update(all => all.filter(a => a.assignmentId !== follower.assignmentId));
        this.toastr.success(`${follower.memberName} no longer has this plan`);
      },
      error: problem => this.toastr.error(problemText(problem, 'The plan could not be removed')),
    });
  }

  remove(): void {
    const plan = this.plan()!;
    const count = this.followers().length;
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Delete ${plan.name}? ${count ? `Members who will have no diet plan after that: ${count}. ` : ''}This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(plan.dietId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Plan deleted');
          this.router.navigate(['/main/dietPlans']);
        },
        error: problem => this.toastr.error(problemText(problem, 'The plan could not be deleted')),
      });
    });
  }
}

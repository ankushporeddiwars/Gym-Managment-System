import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { assignProblem } from '../../../../services/members/assign-plan';
import { MemberList } from '../../../../services/members/member-list';
import { toDay } from '../../../../services/members/member-status';
import { WorkoutList } from '../../../../services/workouts/workout-list';
import { minutesOf, workoutMessage } from '../../../../services/workouts/workout-plan';
import { WorkoutService } from '../../../../services/workouts/workout.service';
import { IUsers } from '../../../dataModels/models/IUser';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { Follower, PlanMembersComponent } from '../../shared/plan-members/plan-members.component';
import { problemText } from '../../../../services/server-problem';

/** One workout plan: its days, and the members who follow it. */
@Component({
  selector: 'app-workout',
  standalone: true,
  imports: [RouterLink, PlanMembersComponent],
  providers: [WorkoutList, MemberList],
  templateUrl: './workout.component.html',
  styleUrl: './workout.component.scss'
})
export class WorkoutComponent implements OnInit {
  readonly list = inject(WorkoutList);
  readonly members = inject(MemberList);
  private readonly service = inject(WorkoutService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly planMembers = viewChild(PlanMembersComponent);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('workoutId')))));

  readonly plan = computed(() => this.list.workouts().find(w => w.workoutId === this.id()));
  readonly days = computed(() => this.plan()!.days.map(day => ({
    name: day.name, minutes: minutesOf(day),
    items: day.items.map(item => ({ ...item, exercise: this.list.exercises().find(e => e.exerciseId === item.exerciseId) })),
  })));
  readonly followers = computed<Follower[]>(() => this.list.assignments().filter(a => a.workoutId === this.id()).map(a => {
    const member = this.members.members().find(m => m.userId === a.userId);
    return { ...a, link: member ? workoutMessage(member, this.plan()!, this.list.exercises()) : null };
  }));
  readonly busy = signal(false);

  readonly problemOf = (member: IUsers) => {
    const current = this.list.assignments().find(a => a.userId === member.userId);
    const workout = this.list.workouts().find(w => w.workoutId === current?.workoutId);
    return assignProblem(member, this.plan()!.workoutId, workout && { id: workout.workoutId, name: workout.name });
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
    this.service.assign({ WorkoutId: this.plan()!.workoutId, UserId: member.userId, StartDate: toDay(new Date()) })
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
      `Delete ${plan.name}? ${count ? `Members who will have no plan after that: ${count}. ` : ''}This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(plan.workoutId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Plan deleted');
          this.router.navigate(['/main/workoutPlans']);
        },
        error: problem => this.toastr.error(problemText(problem, 'The plan could not be deleted')),
      });
    });
  }
}

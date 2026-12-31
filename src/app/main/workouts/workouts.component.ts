import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { MemberList } from '../../../services/members/member-list';
import { dayOf } from '../../../services/members/member-status';
import { WorkoutList } from '../../../services/workouts/workout-list';
import { workoutMessage } from '../../../services/workouts/workout-plan';
import { WorkoutService } from '../../../services/workouts/workout.service';
import { IWorkoutAssignment } from '../../dataModels/models/IWorkout';
import { ExerciseLibraryComponent } from './exercise-library/exercise-library.component';
import { problemText } from '../../../services/server-problem';

type Part = 'Plans' | 'Members' | 'Exercises';

/** The workout plans, the members who follow one, and the exercises they are made of. */
@Component({
  selector: 'app-workouts',
  standalone: true,
  imports: [DatePipe, RouterLink, ExerciseLibraryComponent],
  providers: [WorkoutList, MemberList],
  templateUrl: './workouts.component.html',
  styleUrl: './workouts.component.scss'
})
export class WorkoutsComponent implements OnInit {
  readonly list = inject(WorkoutList);
  readonly members = inject(MemberList);
  private readonly service = inject(WorkoutService);
  private readonly toastr = inject(ToastrService);

  readonly dayOf = dayOf;
  readonly part = signal<Part>('Plans');
  readonly parts = computed(() => [
    { name: 'Plans' as Part, count: this.list.workouts().length },
    { name: 'Members' as Part, count: this.list.assignments().length },
    { name: 'Exercises' as Part, count: this.list.exercises().length },
  ]);
  readonly busy = signal(false);

  readonly plans = computed(() => this.list.workouts().map(plan => ({
    ...plan,
    exercises: plan.days.reduce((sum, day) => sum + day.items.length, 0),
    members: this.list.assignments().filter(a => a.workoutId === plan.workoutId).length,
  })));

  readonly search = signal('');
  readonly followers = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    return this.list.assignments()
      .map(assignment => {
        const plan = this.list.workouts().find(w => w.workoutId === assignment.workoutId);
        const member = this.members.members().find(m => m.userId === assignment.userId);
        return { assignment, plan, link: member && plan ? workoutMessage(member, plan, this.list.exercises()) : null };
      })
      .filter(row => words.every(word => `${row.assignment.memberName} ${row.plan?.name}`.toLowerCase().includes(word)));
  });

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  unassign(assignment: IWorkoutAssignment): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.service.unassign(assignment.assignmentId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.list.assignments.update(all => all.filter(a => a.assignmentId !== assignment.assignmentId));
        this.toastr.success(`${assignment.memberName} no longer has a workout plan`);
      },
      error: problem => this.toastr.error(problemText(problem, 'The plan could not be removed')),
    });
  }
}

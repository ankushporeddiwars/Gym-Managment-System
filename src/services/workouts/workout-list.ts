import { inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { IExercise, IWorkout, IWorkoutAssignment } from '../../app/dataModels/models/IWorkout';
import { WorkoutService } from './workout.service';

/** Loads the exercises, the plans and who follows them. Add it to the page's `providers`. */
@Injectable()
export class WorkoutList {
  private readonly service = inject(WorkoutService);

  readonly exercises = signal<IExercise[]>([]);
  readonly workouts = signal<IWorkout[]>([]);
  readonly assignments = signal<IWorkoutAssignment[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      exercises: this.service.getExercises(),
      workouts: this.service.getWorkouts(),
      assignments: this.service.getAssignments(),
    }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ({ exercises, workouts, assignments }) => {
        this.exercises.set([...exercises].sort((a, b) => a.name.localeCompare(b.name)));
        this.workouts.set([...workouts].sort((a, b) => a.name.localeCompare(b.name)));
        this.assignments.set([...assignments].sort((a, b) => a.memberName.localeCompare(b.memberName)));
      },
      error: () => this.failed.set(true),
    });
  }
}

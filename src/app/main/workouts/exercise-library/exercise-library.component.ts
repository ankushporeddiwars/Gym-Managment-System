import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { finalize, Observable } from 'rxjs';
import { WorkoutList } from '../../../../services/workouts/workout-list';
import { plansWith } from '../../../../services/workouts/workout-plan';
import { WorkoutService } from '../../../../services/workouts/workout.service';
import { IExercise, muscles } from '../../../dataModels/models/IWorkout';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../../services/server-problem';

/** The exercises that plans are made of. The page around it provides `WorkoutList`. */
@Component({
  selector: 'app-exercise-library',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './exercise-library.component.html',
  styleUrl: './exercise-library.component.scss'
})
export class ExerciseLibraryComponent {
  readonly list = inject(WorkoutList);
  private readonly service = inject(WorkoutService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly top = viewChild<ElementRef<HTMLElement>>('top');

  readonly muscles = muscles;
  readonly search = signal('');
  readonly muscle = signal<string | null>(null);
  readonly shown = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    return this.list.exercises().filter(e => (!this.muscle() || e.muscle === this.muscle())
      && words.every(word => `${e.name} ${e.muscle} ${e.equipment}`.toLowerCase().includes(word)));
  });

  readonly open = signal(false);
  readonly editing = signal<IExercise | null>(null);
  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/),
        control => this.isKnown(control.value) ? { known: true } : null]
    }),
    muscle: new FormControl(muscles[0], { nonNullable: true }),
    equipment: new FormControl('', { nonNullable: true }),
    howTo: new FormControl('', { nonNullable: true }),
  });

  show(item: IExercise | null): void {
    this.editing.set(item);
    this.form.reset(item ? { name: item.name, muscle: item.muscle, equipment: item.equipment, howTo: item.howTo } : { muscle: this.muscle() ?? muscles[0] });
    this.open.set(true);
    setTimeout(() => {
      this.top()?.nativeElement.scrollIntoView?.({ block: 'start' });
      this.top()?.nativeElement.querySelector('input')?.focus({ preventScroll: true });
    });
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const value = this.form.getRawValue();
    const id = this.editing()?.exerciseId ?? 0;
    const exercise = {
      ExerciseId: id, Name: value.name.trim(), Muscle: value.muscle, Equipment: value.equipment.trim(), HowTo: value.howTo.trim()
    };
    this.send(id ? this.service.updateExercise(exercise) : this.service.addExercise(exercise), id ? 'Exercise changed' : 'Exercise added');
  }

  remove(item: IExercise): void {
    const plans = plansWith(item.exerciseId, this.list.workouts());
    if (plans.length) {
      this.toastr.error(`${item.name} is used in: ${plans.join(', ')}. Take it out of there first.`);
      return;
    }
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete ${item.name}? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => confirmed && this.send(this.service.removeExercise(item.exerciseId), 'Exercise deleted'));
  }

  private send(request: Observable<any>, done: string): void {
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(done);
        this.open.set(false);
        this.list.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'The exercise could not be saved')),
    });
  }

  private isKnown(name: string): boolean {
    return this.list.exercises().some(e =>
      e.exerciseId !== this.editing?.()?.exerciseId && e.name.toLowerCase() === (name ?? '').trim().toLowerCase());
  }
}

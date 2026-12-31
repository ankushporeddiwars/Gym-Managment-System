import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { WorkoutList } from '../../../../services/workouts/workout-list';
import { WorkoutService } from '../../../../services/workouts/workout.service';
import { ISaveWorkout, IWorkout, IWorkoutDay, IWorkoutItem, levels, muscles, workoutGoals } from '../../../dataModels/models/IWorkout';
import { problemText } from '../../../../services/server-problem';

const text = (value: string) => new FormControl(value, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] });
const wholeNumber = (value: number, min: number, max: number) =>
  new FormControl<number | null>(value, [Validators.required, Validators.pattern(/^\d+$/), Validators.min(min), Validators.max(max)]);

const itemForm = (item?: IWorkoutItem) => new FormGroup({
  exerciseId: new FormControl<number | null>(item?.exerciseId ?? null, Validators.required),
  sets: wholeNumber(item?.sets ?? 3, 1, 20),
  reps: text(item?.reps ?? '10'),
  rest: wholeNumber(item?.rest ?? 60, 0, 600),
  note: new FormControl(item?.note ?? '', { nonNullable: true }),
});
const dayForm = (name: string, items: (IWorkoutItem | undefined)[]) => new FormGroup({
  name: text(name),
  items: new FormArray(items.map(itemForm), Validators.required),
});

/** Makes a plan (workoutPlans/new), copies one (workoutPlans/new?copy=5) or changes one (workoutPlans/5/edit). */
@Component({
  selector: 'app-workout-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  providers: [WorkoutList],
  templateUrl: './workout-form.component.html',
  styleUrl: './workout-form.component.scss'
})
export class WorkoutFormComponent implements OnInit {
  readonly list = inject(WorkoutList);
  private readonly service = inject(WorkoutService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** The plan being changed, or 0. */
  readonly id = toSignal(this.route.paramMap.pipe(map(params => Number(params.get('workoutId')))), { initialValue: 0 });
  private readonly copyId = toSignal(this.route.queryParamMap.pipe(map(params => Number(params.get('copy')))), { initialValue: 0 });
  private readonly source = computed(() => this.list.workouts().find(w => w.workoutId === (this.id() || this.copyId())));
  readonly missing = computed(() => !!this.id() && !this.source());

  readonly goals = workoutGoals;
  readonly levels = levels;
  readonly exercises = computed(() => muscles
    .map(muscle => ({ muscle, items: this.list.exercises().filter(e => e.muscle === muscle) })).filter(group => group.items.length));

  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: text(''),
    goal: new FormControl(workoutGoals[0], { nonNullable: true }),
    level: new FormControl(levels[0], { nonNullable: true }),
    days: new FormArray([dayForm('Day 1', [undefined])], Validators.required),
  });

  constructor() {
    effect(() => {
      const source = this.source();
      if (source) {
        untracked(() => this.fill(source));
      }
    });
  }

  ngOnInit(): void {
    this.list.load();
  }

  get days() {
    return this.form.controls.days;
  }

  addDay(): void {
    this.days.push(dayForm(`Day ${this.days.length + 1}`, [undefined]));
  }

  addItem(day: number): void {
    this.days.at(day).controls.items.push(itemForm());
  }

  move(day: number, item: number, by: number): void {
    const items = this.days.at(day).controls.items;
    const moved = items.at(item);
    items.removeAt(item);
    items.insert(item + by, moved);
  }

  save(): void {
    if (this.busy() || this.missing()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const plan = this.toApi();
    this.busy.set(true);
    (this.id() ? this.service.update(plan) : this.service.add(plan)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: answer => {
        this.toastr.success('Plan saved');
        const id = this.id() || answer?.workoutId;
        this.router.navigate(id ? ['/main/workoutPlans', id] : ['/main/workoutPlans']);
      },
      error: problem => this.toastr.error(problemText(problem, 'The plan could not be saved')),
    });
  }

  private fill(plan: IWorkout): void {
    this.form.patchValue({ name: this.id() ? plan.name : `${plan.name} (copy)`, goal: plan.goal, level: plan.level });
    this.days.clear();
    plan.days.forEach((day: IWorkoutDay) => this.days.push(dayForm(day.name, day.items)));
  }

  private toApi(): ISaveWorkout {
    const value = this.form.getRawValue();
    return {
      WorkoutId: this.id(), Name: value.name.trim(), Goal: value.goal, Level: value.level,
      Days: value.days.map(day => ({
        Name: day.name.trim(),
        Items: day.items.map(item => ({
          ExerciseId: item.exerciseId!, Sets: Number(item.sets), Reps: item.reps.trim(), Rest: Number(item.rest), Note: item.note.trim()
        }))
      }))
    };
  }
}

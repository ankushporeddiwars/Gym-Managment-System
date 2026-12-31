import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { addDays, fromDay } from '../../../../services/members/membership-dates';
import { PtList } from '../../../../services/personal-training/pt-list';
import { bySessionTime, sessionClash } from '../../../../services/personal-training/pt-plan';
import { PtService } from '../../../../services/personal-training/pt.service';
import { IPtPlan } from '../../../dataModels/models/IPtPlan';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

/** Gives a member a trainer and a number of sessions, or changes that. The page around it provides `PtList`. */
@Component({
  selector: 'app-plan-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './plan-form.component.html',
  styles: `
    .count { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.5rem 1.2rem; margin: 1rem 0; }
    #count { width: 10rem; }
    .count .field-error { width: 100%; }
  `
})
export class PlanFormComponent implements OnInit {
  readonly userId = input.required<number>();
  /** The plan to change. Without it a new one is made. */
  readonly plan = input<IPtPlan>();
  /** Gives the number of the plan, if the API answers with it. */
  readonly saved = output<number | undefined>();
  readonly closed = output<void>();

  readonly list = inject(PtList);
  private readonly service = inject(PtService);
  private readonly toastr = inject(ToastrService);

  readonly counts = [8, 12, 24];
  readonly busy = signal(false);
  private readonly today = fromDay(toDay(new Date()));

  // A plan cannot become smaller or shorter than the sessions it already has.
  private readonly sessions = computed(() => [...this.plan()?.sessions ?? []].sort(bySessionTime));
  readonly fewest = computed(() => Math.max(1, this.sessions().length));
  readonly firstSession = computed(() => this.sessions().length ? fromDay(this.sessions()[0].date) : null);
  readonly lastSession = computed(() => this.sessions().length ? fromDay(this.sessions().at(-1)!.date) : null);

  readonly form = new FormGroup({
    trainer: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    count: new FormControl<number | null>(8, [Validators.required, Validators.pattern(/^\d+$/), Validators.max(200),
      control => Number(control.value) < this.fewest() ? { tooFew: true } : null]),
    start: new FormControl<Date | null>(this.today, Validators.required),
    end: new FormControl<Date | null>(addDays(this.today, 59), Validators.required),
    goal: new FormControl('', { nonNullable: true }),
  }, { validators: () => this.rules() });

  ngOnInit(): void {
    const plan = this.plan();
    if (plan) {
      this.form.reset({
        trainer: plan.trainer, count: plan.sessionCount, goal: plan.goal, start: fromDay(plan.startDate), end: fromDay(plan.endDate)
      });
    }
  }

  isWrong(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error(this.form.errors?.['clash'] ?? 'Please correct the marked fields');
      return;
    }
    const value = this.form.getRawValue();
    // "coach sam" is the same trainer as "Coach Sam".
    const typed = value.trainer.trim();
    const trainer = this.list.trainers().find(name => name.toLowerCase() === typed.toLowerCase()) ?? typed;
    const plan = {
      PlanId: this.plan()?.planId ?? 0, UserId: this.userId(), Trainer: trainer, Goal: value.goal.trim(),
      SessionCount: Number(value.count), StartDate: toDay(value.start!), EndDate: toDay(value.end!)
    };
    this.busy.set(true);
    (this.plan() ? this.service.update(plan) : this.service.add(plan)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: answer => {
        this.toastr.success(this.plan() ? 'Changes saved' : `${plan.Trainer} is assigned`);
        this.saved.emit(answer?.planId);
      },
      error: problem => this.toastr.error(problemText(problem, 'The training could not be saved')),
    });
  }

  private rules(): ValidationErrors | null {
    if (!this.form) {
      return null;
    }
    const { start, end, trainer } = this.form.getRawValue();
    if (start && end && end < start) {
      return { order: true };
    }
    // Another trainer has to have time for the sessions that are already planned.
    const plan = this.plan();
    if (plan && trainer.trim().toLowerCase() !== plan.trainer.toLowerCase()) {
      const others = this.list.plans().filter(p => p.planId !== plan.planId);
      for (const session of plan.sessions.filter(s => s.status === 'Planned' && dayOf(s.date) >= toDay(this.today))) {
        const clash = sessionClash(others, this.list.classes(), trainer, session);
        if (clash) {
          return { clash: `Session on ${dayOf(session.date).split('-').reverse().join('/')}: ${clash}` };
        }
      }
    }
    return null;
  }
}

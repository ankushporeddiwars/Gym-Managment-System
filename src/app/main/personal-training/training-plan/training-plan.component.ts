import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { endsTomorrow } from '../../../../services/classes/class-plan';
import { MemberList } from '../../../../services/members/member-list';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { PtList } from '../../../../services/personal-training/pt-list';
import { bySessionTime, countSessions, planBadge, planStatus, sessionClash } from '../../../../services/personal-training/pt-plan';
import { PtService } from '../../../../services/personal-training/pt.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { PlanFormComponent } from '../plan-form/plan-form.component';
import { SessionListComponent } from '../session-list/session-list.component';
import { problemText } from '../../../../services/server-problem';

/** The sessions of one member with one trainer: what is used, what is left, and planning the next one. */
@Component({
  selector: 'app-training-plan',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, RouterLink, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule,
    PlanFormComponent, SessionListComponent],
  providers: [PtList, MemberList, dayMonthDates],
  templateUrl: './training-plan.component.html',
  styleUrl: './training-plan.component.scss'
})
export class TrainingPlanComponent implements OnInit {
  readonly list = inject(PtList);
  readonly members = inject(MemberList);
  private readonly service = inject(PtService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('planId')))));

  readonly badge = planBadge;
  readonly dayOf = dayOf;
  readonly fromDay = fromDay;
  readonly lengths = [30, 45, 60, 90];

  readonly plan = computed(() => this.list.plans().find(p => p.planId === this.id()));
  readonly counts = computed(() => countSessions(this.plan()!));
  readonly status = computed(() => planStatus(this.plan()!));
  private readonly rows = computed(() => {
    const plan = this.plan()!;
    return [...plan.sessions].sort(bySessionTime).map(session => ({ plan, session }));
  });
  readonly planned = computed(() => this.rows().filter(r => r.session.status === 'Planned'));
  /** The latest first. */
  readonly used = computed(() => this.rows().filter(r => r.session.status !== 'Planned').reverse());

  readonly editing = signal(false);
  readonly busy = signal(false);
  readonly form = new FormGroup({
    date: new FormControl<Date | null>(null, Validators.required),
    start: new FormControl('', { nonNullable: true, validators: Validators.required }),
    minutes: new FormControl(60, { nonNullable: true }),
  }, { validators: () => this.rules() });

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  isWrong(field: 'date' | 'start'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  addSession(): void {
    // Until the plans are loaded again, the check for other sessions would miss the one just saved.
    if (this.busy() || this.list.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error(this.form.errors?.['clash'] ?? 'Please correct the marked fields');
      return;
    }
    const { date, start, minutes } = this.form.getRawValue();
    this.busy.set(true);
    this.service.addSession({ PlanId: this.plan()!.planId, Date: toDay(date!), Start: start, Minutes: minutes })
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Session planned');
          // The next one is often at the same time on another day.
          this.form.reset({ date: null, start, minutes });
          this.list.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The session could not be saved')),
      });
  }

  saved(): void {
    this.editing.set(false);
    this.list.load();
  }

  remove(): void {
    const plan = this.plan()!;
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete the training of ${plan.memberName} with ${plan.trainer}? `
      + (plan.sessions.length ? `Planned sessions that will be removed: ${plan.sessions.length}. ` : '') + 'This cannot be undone.';
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(plan.planId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Training deleted');
          this.router.navigate(['/main/ptSessions']);
        },
        error: problem => this.toastr.error(problemText(problem, 'The training could not be deleted')),
      });
    });
  }

  private rules(): ValidationErrors | null {
    const plan = this.plan?.();
    if (!this.form || !plan) {
      return null;
    }
    const { date, start, minutes } = this.form.getRawValue();
    if (!start) {
      return null;
    }
    if (endsTomorrow({ start, minutes })) {
      return { late: true };
    }
    const clash = date && sessionClash(this.list.plans(), this.list.classes(), plan.trainer, { date: toDay(date), start, minutes });
    return clash ? { clash } : null;
  }
}

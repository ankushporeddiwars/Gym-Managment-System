import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { toDay } from '../../../../services/members/member-status';
import { addDays } from '../../../../services/members/membership-dates';
import { ContactType, contactTypes } from '../../../dataModels/models/IEnquiry';
import { dayMonthDates } from '../day-month-date-adapter';

const inDays = (days: number): Date => {
  const now = new Date();
  return addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), days);
};

/** The planned contact as part of a form: a call tomorrow, unless something else is chosen. */
export const nextStepForm = () => new FormGroup({
  type: new FormControl<ContactType>('Call', { nonNullable: true }),
  date: new FormControl<Date | null>(inDays(1), { nonNullable: true, validators: Validators.required }),
});

/** How and when to contact somebody next. */
@Component({
  selector: 'app-next-step',
  standalone: true,
  imports: [ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  template: `
    <div [formGroup]="form()">
      <fieldset class="choices">
        <legend class="matHeading">Contact by</legend>
        @for (type of types; track type) {
        <label><input type="radio" [value]="type" formControlName="type"><span>{{ type }}</span></label>
        }
      </fieldset>
      <div class="days" role="group" aria-label="Quick dates">
        @for (choice of quickDays; track choice.days) {
        <button type="button" class="btn btn-secondary btn-sm" [class.on]="isDay(choice.days)" [attr.aria-pressed]="isDay(choice.days)"
          (click)="form().controls.date.setValue(inDays(choice.days))">{{ choice.name }}</button>
        }
      </div>
      <label for="nextDate" class="matHeading">Date <strong>*</strong></label>
      <mat-form-field class="d-flex" appearance="outline">
        <input id="nextDate" matInput formControlName="date" [matDatepicker]="picker" [min]="today" placeholder="dd/mm/yyyy">
        <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
        <mat-datepicker #picker></mat-datepicker>
      </mat-form-field>
      @if (form().controls.date.invalid && form().controls.date.touched) {
      <div class="field-error">Choose today or a later day.</div>
      }
    </div>
  `,
  styles: `
    .days { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0; }
    .days .on { border-color: var(--gym-action); color: var(--gym-action); }
  `
})
export class NextStepComponent {
  readonly form = input.required<ReturnType<typeof nextStepForm>>();
  readonly types = contactTypes;
  readonly today = inDays(0);
  readonly inDays = inDays;
  readonly quickDays = [{ name: 'Today', days: 0 }, { name: 'Tomorrow', days: 1 }, { name: 'In 3 days', days: 3 }, { name: 'In a week', days: 7 }];

  isDay(days: number): boolean {
    const date = this.form().controls.date.value;
    return !!date && toDay(date) === toDay(inDays(days));
  }
}

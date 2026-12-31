import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { MeasurementList } from '../../../../services/measurements/measurement-list';
import { MeasurementService } from '../../../../services/measurements/measurement.service';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { IMeasurement, MeasureKey, measures } from '../../../dataModels/models/IMeasurement';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

/** Writes down what was measured, or changes it. The page around it provides `MeasurementList`. */
@Component({
  selector: 'app-measurement-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './measurement-form.component.html',
})
export class MeasurementFormComponent implements OnInit {
  readonly userId = input.required<number>();
  /** The measurement to change. Without it a new one is made. */
  readonly measurement = input<IMeasurement | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly list = inject(MeasurementList);
  private readonly service = inject(MeasurementService);
  private readonly toastr = inject(ToastrService);

  readonly measures = measures;
  readonly today = fromDay(toDay(new Date()));
  readonly busy = signal(false);
  readonly values = new FormGroup(Object.fromEntries(measures.map(({ key, min, max }) => [key,
    new FormControl<number | null>(null, [Validators.min(min), Validators.max(max), ...(key === 'weight' ? [Validators.required] : [])])
  ])) as Record<MeasureKey, FormControl<number | null>>);
  readonly form = new FormGroup({
    date: new FormControl<Date | null>(this.today, [Validators.required, control => this.isTaken(control.value) ? { taken: true } : null]),
    values: this.values,
    note: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const old = this.measurement();
    if (old) {
      this.form.patchValue({ date: fromDay(old.date), note: old.note, values: old });
    } else {
      this.form.controls.date.updateValueAndValidity();
    }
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
    const { date, note, values: v } = this.form.getRawValue();
    const id = this.measurement()?.measurementId ?? 0;
    const sent = {
      MeasurementId: id, UserId: this.userId(), Date: toDay(date!), Weight: v.weight!, BodyFat: v.bodyFat,
      Chest: v.chest, Waist: v.waist, Hips: v.hips, Arm: v.arm, Thigh: v.thigh, Note: note.trim()
    };
    this.busy.set(true);
    (id ? this.service.update(sent) : this.service.add(sent)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success('Measurement saved');
        this.saved.emit();
      },
      error: problem => this.toastr.error(problemText(problem, 'The measurement could not be saved')),
    });
  }

  private isTaken(date: Date | null): boolean {
    // The first check runs before the inputs are there; ngOnInit checks again.
    return !!date && this.list.measurements().some(m => m.date === toDay(date) && m.measurementId !== this.measurement?.()?.measurementId);
  }
}

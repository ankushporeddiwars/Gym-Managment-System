import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { weekDays } from '../../../../services/classes/class-plan';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { StaffList } from '../../../../services/staff/staff-list';
import { shiftClash } from '../../../../services/staff/staff-plan';
import { StaffService } from '../../../../services/staff/staff.service';
import { ISaveStaff, IShift, IStaff, staffRoles } from '../../../dataModels/models/IStaff';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

const text = (...validators: any[]) => new FormControl('', { nonNullable: true, validators });
const shiftForm = (shift: IShift) => new FormGroup({
  days: new FormControl(shift.days, { nonNullable: true, validators: Validators.required }),
  start: new FormControl(shift.start, { nonNullable: true, validators: Validators.required }),
  end: new FormControl(shift.end, { nonNullable: true, validators: Validators.required }),
}, { validators: group => group.value.start && group.value.start === group.value.end ? { empty: true } : null });

/** Adds somebody to the staff (staff/new) or changes them (staff/5/edit). */
@Component({
  selector: 'app-staff-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [StaffList, dayMonthDates],
  templateUrl: './staff-form.component.html',
  styles: `
    .shift { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.8rem 1.2rem; padding: 1rem 0; border-top: 1px solid var(--gym-line); }
    .shift .choices { margin: 0; }
    .shift .btn { margin-left: auto; }
    .field-error { width: 100%; }
    .buttons { margin-top: 0.6rem; }
  `
})
export class StaffFormComponent implements OnInit {
  readonly list = inject(StaffList);
  private readonly service = inject(StaffService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);

  /** The person being changed, or 0. */
  readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('staffId')))), { initialValue: 0 });
  private readonly person = computed(() => this.list.staff().find(s => s.staffId === this.id()));
  readonly missing = computed(() => !!this.id() && !this.person());

  readonly roles = staffRoles;
  readonly weekDays = weekDays;
  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: text(Validators.required, Validators.pattern(/\S/), (control: any) => this.isKnown(control.value) ? { known: true } : null),
    role: text(Validators.required),
    contactNumber: text(Validators.required, Validators.pattern(/^\d{7,15}$/)),
    email: text(Validators.email),
    address: text(),
    emergencyContact: text(),
    joinedOn: new FormControl<Date | null>(fromDay(toDay(new Date())), Validators.required),
    leftOn: new FormControl<Date | null>(null),
    salary: new FormControl<number | null>(null, [Validators.min(0), Validators.max(10_000_000)]),
    sessionPay: new FormControl<number | null>(null, [Validators.min(0), Validators.max(100_000)]),
    note: text(),
    shifts: new FormArray<ReturnType<typeof shiftForm>>([], control => {
      const clash = shiftClash((control as FormArray).getRawValue().filter((s: IShift) => s.start && s.end));
      return clash ? { clash } : null;
    }),
  }, {
    validators: group => {
      const { joinedOn, leftOn } = group.value;
      return joinedOn && leftOn && leftOn < joinedOn ? { order: true } : null;
    }
  });

  constructor() {
    effect(() => {
      const person = this.person();
      if (person) {
        untracked(() => this.fill(person));
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  get shifts() {
    return this.form.controls.shifts;
  }

  isWrong(name: 'name' | 'role' | 'contactNumber' | 'email' | 'joinedOn' | 'leftOn' | 'salary' | 'sessionPay'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  /** The first one is filled in with usual times, the next ones are empty. */
  addShift(): void {
    this.shifts.push(shiftForm(this.shifts.length ? { days: [], start: '', end: '' } : { days: [1, 2, 3, 4, 5, 6], start: '06:00', end: '14:00' }));
  }

  toggle(shift: number, day: number): void {
    const control = this.shifts.at(shift).controls.days;
    control.setValue(control.value.includes(day) ? control.value.filter(d => d !== day) : [...control.value, day].sort());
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
    const staff = this.toApi();
    this.busy.set(true);
    (this.id() ? this.service.update(staff) : this.service.add(staff)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: answer => {
        this.toastr.success(`${staff.Name} was saved`);
        const id = this.id() || answer?.staffId;
        this.router.navigate(id ? ['/main/staff', id] : ['/main/staff']);
      },
      error: problem => this.toastr.error(problemText(problem, `${staff.Name} could not be saved`)),
    });
  }

  private fill(person: IStaff): void {
    this.shifts.clear();
    person.shifts.forEach(shift => this.shifts.push(shiftForm(shift)));
    const { shifts, ...rest } = person;
    this.form.patchValue({
      ...rest, sessionPay: person.sessionPay ?? null, contactNumber: String(person.contactNumber), joinedOn: fromDay(person.joinedOn), leftOn: person.leftOn ? fromDay(person.leftOn) : null
    });
  }

  /** Classes and training plans know trainers by name, so two people cannot have the same one. */
  private isKnown(name: string): boolean {
    return !!this.list?.staff().some(s => s.staffId !== this.id?.() && s.name.trim().toLowerCase() === (name ?? '').trim().toLowerCase());
  }

  private toApi(): ISaveStaff {
    const v = this.form.getRawValue();
    return {
      StaffId: this.id(), Name: v.name.trim(), Role: v.role, ContactNumber: Number(v.contactNumber), Email: v.email.trim(), Address: v.address.trim(),
      EmergencyContact: v.emergencyContact.trim(), JoinedOn: toDay(v.joinedOn!), LeftOn: v.leftOn && toDay(v.leftOn), Salary: v.salary,
      SessionPay: v.role === 'Trainer' ? v.sessionPay : null, Note: v.note.trim(),
      Shifts: v.shifts.map(s => ({ Days: s.days, Start: s.start, End: s.end }))
    };
  }
}

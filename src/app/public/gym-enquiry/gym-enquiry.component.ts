import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { GymService } from '../../../services/gym/gym.service';
import { goals } from '../../dataModels/models/IEnquiry';
import { IPublicGym } from '../../dataModels/models/IGym';

const text = (...rules: any[]) => new FormControl('', { nonNullable: true, validators: rules });

/** The enquiry form of the public page. The gym finds it in Enquiry and in Follow Ups. */
@Component({
  selector: 'app-gym-enquiry',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gym-enquiry.component.html',
})
export class GymEnquiryComponent {
  private readonly service = inject(GymService);
  readonly gym = input.required<IPublicGym>();
  readonly packageId = input<number | null>(null);
  readonly goals = goals;
  readonly tried = signal(false);
  readonly busy = signal(false);
  readonly failed = signal(false);
  /** First name of the person who sent it. */
  readonly sentBy = signal('');

  readonly form = new FormGroup({
    firstName: text(Validators.required, Validators.pattern(/\S/), Validators.maxLength(50)),
    lastName: text(Validators.maxLength(50)),
    phone: text(Validators.required, Validators.pattern(/^\s*\+?(\s*-?\s*\d){7,15}\s*$/)),
    email: text(Validators.email),
    goal: text(),
    packageId: new FormControl<number | null>(null),
    note: text(Validators.maxLength(500)),
  });

  constructor() {
    effect(() => this.form.controls.packageId.setValue(this.packageId()));
  }

  isWrong(field: 'firstName' | 'phone' | 'email'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.tried());
  }

  send(): void {
    this.tried.set(true);
    this.failed.set(false);
    if (this.form.invalid || this.busy()) {
      return;
    }
    const value = this.form.getRawValue();
    const firstName = value.firstName.trim();
    this.busy.set(true);
    this.service.sendEnquiry(this.gym().code, {
      FirstName: firstName, LastName: value.lastName.trim(), ContactNumber: Number(value.phone.replace(/\D/g, '')), Email: value.email.trim(),
      Goal: value.goal, PackageId: value.packageId, Note: value.note.trim()
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.sentBy.set(firstName);
        this.form.reset();
        this.tried.set(false);
      },
      error: () => this.failed.set(true),
    });
  }
}

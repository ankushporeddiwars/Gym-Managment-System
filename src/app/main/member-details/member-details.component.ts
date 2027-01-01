import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { MemberList } from '../../../services/members/member-list';
import { toDay } from '../../../services/members/member-status';
import { fromDay } from '../../../services/members/membership-dates';
import { problemText } from '../../../services/server-problem';
import { ISaveMemberDetails, IUsers } from '../../dataModels/models/IUser';
import { dayMonthDates } from '../shared/day-month-date-adapter';
import { MemberSummaryComponent } from '../shared/member-summary/member-summary.component';

const text = (...rules: any[]) => new FormControl('', { nonNullable: true, validators: rules });

/** main/allUsers/5 corrects the name, phone and other details of member 5. The rules are those of the registration. */
@Component({
  selector: 'app-member-details',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule, MemberSummaryComponent],
  providers: [MemberList, dayMonthDates],
  templateUrl: './member-details.component.html'
})
export class MemberDetailsComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly service = inject(AllUserService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);

  readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('userId')))), { initialValue: 0 });
  readonly member = computed(() => this.list.members().find(m => m.userId === this.id()));
  readonly today = new Date();
  readonly busy = signal(false);
  readonly form = new FormGroup({
    firstName: text(Validators.required, Validators.pattern(/\S/)),
    lastName: text(Validators.required, Validators.pattern(/\S/)),
    dateOfBirth: new FormControl<Date | null>(null, Validators.required),
    gender: text(),
    height: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(1000)]),
    weight: new FormControl<number | null>(null, [Validators.min(1), Validators.max(1000)]),
    contactNumber: text(Validators.required, Validators.pattern(/^\d{7,15}$/)),
    email: text(Validators.required, Validators.email),
    address: text(),
    city: text(),
    messagesOk: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const member = this.member();
      if (member) {
        untracked(() => this.fill(member));
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  isWrong(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.busy() || !this.member()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const details = this.toApi();
    this.busy.set(true);
    this.service.updateDetails(this.id(), details).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`${details.FirstName} ${details.LastName} was saved`);
        this.router.navigate(['/main/allUsers']);
      },
      error: problem => this.toastr.error(problemText(problem, 'The details could not be saved')),
    });
  }

  private fill(member: IUsers): void {
    this.form.reset({
      firstName: member.firstName, lastName: member.lastName, dateOfBirth: member.dateOfBirth ? fromDay(member.dateOfBirth) : null, gender: member.gender ?? '',
      height: member.height || null, weight: member.weight || null, contactNumber: String(member.contactNumber ?? ''), email: member.email ?? '',
      address: member.address ?? '', city: member.city ?? '', messagesOk: !!member.messagesOk
    });
  }

  private toApi(): ISaveMemberDetails {
    const v = this.form.getRawValue();
    return {
      FirstName: v.firstName.trim(), LastName: v.lastName.trim(), ContactNumber: Number(v.contactNumber), Gender: v.gender, Address: v.address.trim(), City: v.city.trim(),
      Email: v.email.trim(), Height: Number(v.height), Weight: Number(v.weight), DateOfBirth: toDay(v.dateOfBirth!), MessagesOk: v.messagesOk
    };
  }
}

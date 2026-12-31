import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { UserRenewalService } from '../../../services/Renewal/user-renewal.service';
import { MessageOffer } from '../../../services/messages/message-offer';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, matchesText, memberStatus } from '../../../services/members/member-status';
import { fromDay, membershipEnd, renewalStart, toDateOnly } from '../../../services/members/membership-dates';
import { PaymentMethod, paymentMethods } from '../../dataModels/models/IPayment';
import { IUsers } from '../../dataModels/models/IUser';
import { dayMonthDates } from '../shared/day-month-date-adapter';
import { MembershipCardComponent } from '../shared/membership-card/membership-card.component';
import { MemberSummaryComponent } from '../shared/member-summary/member-summary.component';
import { MemberTableComponent } from '../shared/member-table/member-table.component';
import { problemText } from '../../../services/server-problem';

/**
 * main/renewal lists the members to renew, main/renewal/5 renews member 5.
 */
@Component({
  selector: 'app-user-renewal',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule,
    MatInputModule, MemberTableComponent, MemberSummaryComponent, MembershipCardComponent, RouterLink, CurrencyPipe],
  providers: [MemberList, dayMonthDates],
  templateUrl: './user-renewal.component.html',
  styleUrl: './user-renewal.component.scss'
})
export class UserRenewalComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly renewalService = inject(UserRenewalService);
  private readonly toastr = inject(ToastrService);
  private readonly messageOffer = inject(MessageOffer);
  private readonly router = inject(Router);

  readonly userId = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => params.get('userId'))));
  readonly member = computed(() => this.list.members().find(m => String(m.userId) === this.userId()));

  // The list, when no member is chosen
  readonly search = signal('');
  readonly toRenew = computed(() => {
    const text = this.search().trim();
    return text
      ? this.list.members().filter(m => matchesText(m, text))
      : this.list.members()
        .filter(m => ['Expired', 'Expiring soon'].includes(memberStatus(m)))
        .sort((a, b) => dayOf(b.endDate).localeCompare(dayOf(a.endDate)));
  });

  // The form, for one member
  readonly methods = paymentMethods;
  readonly busy = signal(false);
  readonly activePackages = computed(() => this.list.packages().filter(p => p.isActive));
  readonly currentPackage = computed(() => this.list.packages().find(p => p.id === this.member()?.packageId));
  readonly oldPending = computed(() => this.member()?.remainingAmount ?? 0);

  readonly form = new FormGroup({
    packageId: new FormControl<number | null>(null, Validators.required),
    start: new FormControl<Date | null>(null, Validators.required),
    end: new FormControl<Date | null>(null, Validators.required),
    fees: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    paid: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    paymentMethod: new FormControl<PaymentMethod>('Cash', { nonNullable: true }),
    payDate: new FormControl<Date | null>(null),
  }, { validators: () => this.rules() });

  readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() });
  readonly total = computed(() => this.oldPending() + Number(this.value().fees));
  readonly pending = computed(() => Math.max(0, this.total() - Number(this.value().paid)));

  readonly paidNow = computed(() => Number(this.value().paid));
  readonly packageText = computed(() => {
    const chosen = this.findPackage(this.value().packageId);
    return chosen ? `${chosen.package}, ${chosen.months}` : '';
  });

  constructor() {
    const { packageId, start, fees, paid } = this.form.controls;
    packageId.valueChanges.pipe(takeUntilDestroyed()).subscribe(id => {
      const chosen = this.findPackage(id);
      if (chosen) {
        fees.setValue(chosen.fee);
      }
      this.fillEnd();
    });
    start.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.fillEnd());
    // Paid in full unless changed.
    fees.valueChanges.pipe(takeUntilDestroyed()).subscribe(fee => paid.setValue(this.oldPending() + Number(fee)));

    effect(() => {
      const member = this.member();
      if (member) {
        untracked(() => this.startForm(member));
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  isWrong(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  renew(): void {
    const member = this.member();
    if (!member || this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const value = this.form.getRawValue();
    this.busy.set(true);
    this.renewalService.renewMembership({
      UserId: member.userId,
      PackageId: value.packageId!,
      StartDate: toDateOnly(value.start)!,
      EndDate: toDateOnly(value.end)!,
      Fees: Number(value.fees),
      PaidAmount: Number(value.paid),
      RemainingAmount: this.pending(),
      RemaingAmtPayDate: this.pending() > 0 ? toDateOnly(value.payDate) : null,
      PaymentMethod: value.paymentMethod,
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`${member.firstName} ${member.lastName} renewed`);
        this.router.navigate(['/main/renewal']);
        this.messageOffer.show('Renewed', m => m.userId === member.userId);
      },
      error: problem => this.toastr.error(problemText(problem, 'The membership could not be renewed')),
    });
  }

  private startForm(member: IUsers): void {
    this.form.reset();
    this.form.controls.start.setValue(renewalStart(fromDay(member.endDate)));
    const current = this.currentPackage();
    if (current?.isActive) {
      this.form.controls.packageId.setValue(current.id);
    }
  }

  private fillEnd(): void {
    const chosen = this.findPackage(this.form.controls.packageId.value);
    const start = this.form.controls.start.value;
    if (chosen && start) {
      this.form.controls.end.setValue(membershipEnd(start, chosen.duration));
    }
  }

  private findPackage(id: number | null) {
    return this.activePackages().find(p => p.id === id);
  }

  /** Rules that compare fields with each other or with the current membership. */
  private rules(): ValidationErrors | null {
    const member = this.member();
    if (!this.form || !member) {
      return null;
    }
    const { start, end, fees, paid, payDate } = this.form.getRawValue();
    const total = this.oldPending() + Number(fees);
    const errors: ValidationErrors = {};
    if (start && start <= fromDay(member.endDate)) {
      errors['overlap'] = true;
    }
    if (start && end && end < start) {
      errors['endBeforeStart'] = true;
    }
    if (Number(paid) > total) {
      errors['paidTooMuch'] = true;
    }
    if (Number(paid) < total && !payDate) {
      errors['payDateMissing'] = true;
    }
    return Object.keys(errors).length ? errors : null;
  }
}

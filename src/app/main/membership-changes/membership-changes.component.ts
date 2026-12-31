import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize, map, Observable } from 'rxjs';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, hasFreeze, matchesText, memberStatus } from '../../../services/members/member-status';
import { addDays, countDays, fromDay, toDateOnly } from '../../../services/members/membership-dates';
import { MembershipService } from '../../../services/members/membership.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { dayMonthDates } from '../shared/day-month-date-adapter';
import { MemberSummaryComponent } from '../shared/member-summary/member-summary.component';
import { MemberTableComponent } from '../shared/member-table/member-table.component';
import { problemText } from '../../../services/server-problem';

/**
 * main/membershipChanges lists frozen members, main/membershipChanges/5 freezes, resumes or cancels member 5.
 */
@Component({
  selector: 'app-membership-changes',
  standalone: true,
  imports: [ReactiveFormsModule, MatCardModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule,
    MatInputModule, MemberTableComponent, MemberSummaryComponent, RouterLink, CurrencyPipe, DatePipe],
  providers: [MemberList, dayMonthDates],
  templateUrl: './membership-changes.component.html',
  styleUrl: './membership-changes.component.scss'
})
export class MembershipChangesComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly service = inject(MembershipService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly userId = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => params.get('userId'))));
  readonly member = computed(() => this.list.members().find(m => String(m.userId) === this.userId()));
  readonly today = toDayStart(new Date());
  readonly dayOf = dayOf;
  readonly busy = signal(false);

  // The list, when no member is chosen
  readonly search = signal('');
  readonly shown = computed(() => {
    const text = this.search().trim();
    return this.list.members().filter(m => text ? matchesText(m, text) : hasFreeze(m));
  });

  // One member
  readonly ended = computed(() => {
    const member = this.member();
    return !!member && ['Expired', 'Cancelled'].includes(memberStatus(member));
  });
  /** The running or planned freeze, with the end date if it is stopped today. */
  readonly freeze = computed(() => {
    const member = this.member();
    if (!member || !hasFreeze(member)) {
      return null;
    }
    const from = fromDay(member.freezeFrom!);
    const to = fromDay(member.freezeTo!);
    const started = from < this.today;
    const unused = countDays(started ? this.today : from, to);
    return { from, to, reason: member.freezeReason, planned: from > this.today, endIfStopped: addDays(fromDay(member.endDate), -unused) };
  });

  readonly freezeForm = new FormGroup({
    from: new FormControl<Date | null>(null, Validators.required),
    to: new FormControl<Date | null>(null, Validators.required),
    reason: new FormControl('', { nonNullable: true }),
  });
  private readonly freezeValue = toSignal(this.freezeForm.valueChanges.pipe(map(() => this.freezeForm.getRawValue())),
    { initialValue: this.freezeForm.getRawValue() });
  readonly firstDay = computed(() => {
    const start = this.member() ? fromDay(this.member()!.startDate) : this.today;
    return start > this.today ? start : this.today;
  });
  readonly lastDay = computed(() => this.member() ? fromDay(this.member()!.endDate) : null);
  readonly days = computed(() => {
    const { from, to } = this.freezeValue();
    return from && to && to >= from ? countDays(from, to) : 0;
  });
  readonly newEnd = computed(() => this.days() && this.lastDay() ? addDays(this.lastDay()!, this.days()) : null);

  readonly reasons = ['Moving away', 'Health', 'Too expensive', 'Not using it', 'Joined another gym', 'Other'];
  readonly cancelForm = new FormGroup({
    reason: new FormControl('', { nonNullable: true, validators: Validators.required }),
    note: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.list.load();
  }

  saveFreeze(): void {
    const member = this.member();
    const { from, to, reason } = this.freezeForm.getRawValue();
    const end = this.newEnd();
    if (!member || this.freezeForm.invalid || !from || !to || !end) {
      this.freezeForm.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    this.send(this.service.freeze({
      UserId: member.userId, From: toDateOnly(from)!, To: toDateOnly(to)!, Reason: reason.trim(), EndDate: toDateOnly(end)!,
    }), 'Membership frozen');
  }

  resume(): void {
    const freeze = this.freeze();
    if (freeze) {
      this.send(this.service.resume({
        UserId: this.member()!.userId, On: toDateOnly(this.today)!, EndDate: toDateOnly(freeze.endIfStopped)!,
      }), freeze.planned ? 'Freeze removed' : 'Membership resumed');
    }
  }

  cancel(): void {
    const member = this.member();
    if (!member || this.cancelForm.invalid) {
      this.cancelForm.markAllAsTouched();
      return;
    }
    const { reason, note } = this.cancelForm.getRawValue();
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Cancel the membership of ${member.firstName} ${member.lastName} today? The remaining days are lost.`;
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.send(this.service.cancel({
          UserId: member.userId,
          On: toDateOnly(this.today)!,
          Reason: note.trim() ? `${reason}: ${note.trim()}` : reason,
        }), 'Membership cancelled');
      }
    });
  }

  private send(request: Observable<any>, message: string): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(message);
        this.freezeForm.reset();
        this.cancelForm.reset();
        this.list.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'The change could not be saved')),
    });
  }
}

const toDayStart = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

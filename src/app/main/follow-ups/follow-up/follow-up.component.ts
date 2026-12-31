import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { EnquiryList } from '../../../../services/enquiry/enquiry-list';
import { enquiryMessage, enquiryStage, stageBadge } from '../../../../services/enquiry/enquiry-stage';
import { EnquiryService } from '../../../../services/enquiry/enquiry.service';
import { dayOf, initialsOf } from '../../../../services/members/member-status';
import { toDateOnly } from '../../../../services/members/membership-dates';
import { ContactType, contactTypes, lostReasons, Outcome, outcomes } from '../../../dataModels/models/IEnquiry';
import { NextStepComponent, nextStepForm } from '../../shared/next-step/next-step.component';
import { problemText } from '../../../../services/server-problem';

/** One enquiry: its history, and a form for the contact that just took place. */
@Component({
  selector: 'app-follow-up',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, NextStepComponent],
  providers: [EnquiryList],
  templateUrl: './follow-up.component.html',
  styleUrl: './follow-up.component.scss'
})
export class FollowUpComponent implements OnInit {
  readonly list = inject(EnquiryList);
  private readonly enquiryService = inject(EnquiryService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('enquiryId')))));

  readonly types = contactTypes;
  readonly outcomes = outcomes;
  readonly reasons = lostReasons;
  readonly stageOf = enquiryStage;
  readonly badge = stageBadge;
  readonly dayOf = dayOf;
  readonly initialsOf = initialsOf;
  readonly message = enquiryMessage;

  readonly enquiry = computed(() => this.list.enquiries().find(e => e.enquiryId === this.id()));
  /** The newest first. */
  readonly history = computed(() => [...this.enquiry()?.followUps ?? []].reverse());

  readonly busy = signal(false);
  readonly form = new FormGroup({
    type: new FormControl<ContactType>('Call', { nonNullable: true }),
    outcome: new FormControl<Outcome | null>(null, Validators.required),
    note: new FormControl('', { nonNullable: true }),
    reason: new FormControl({ value: '', disabled: true }, { nonNullable: true, validators: Validators.required }),
    next: nextStepForm(),
  });

  constructor() {
    // Start with the kind of contact that was planned.
    effect(() => {
      const planned = this.enquiry()?.nextType;
      if (planned) {
        untracked(() => this.form.controls.type.setValue(planned));
      }
    });
    // Either the next contact is planned, or there is a reason why there is none.
    const { outcome, reason, next } = this.form.controls;
    outcome.valueChanges.pipe(takeUntilDestroyed()).subscribe(value => {
      const lost = value === 'Not interested';
      lost ? reason.enable() : reason.disable();
      lost ? next.disable() : next.enable();
    });
  }

  ngOnInit(): void {
    this.list.load();
  }

  save(): void {
    const enquiry = this.enquiry();
    if (!enquiry || this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const value = this.form.getRawValue();
    const lost = value.outcome === 'Not interested';
    this.busy.set(true);
    this.enquiryService.addFollowUp({
      EnquiryId: enquiry.enquiryId,
      Date: toDateOnly(new Date())!,
      Type: value.type,
      Outcome: value.outcome!,
      Note: value.note.trim(),
      NextType: lost ? null : value.next.type,
      NextDate: lost ? null : toDateOnly(value.next.date),
      LostReason: lost ? value.reason : null,
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(lost ? 'Enquiry closed' : 'Follow up saved');
        this.router.navigate(['/main/followUps']);
      },
      error: problem => this.toastr.error(problemText(problem, 'The follow up could not be saved')),
    });
  }
}

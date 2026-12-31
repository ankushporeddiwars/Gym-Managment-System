import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { EnquiryList } from '../../../services/enquiry/enquiry-list';
import { EnquiryStage, enquiryStage, enquiryStages, matchesEnquiry, stageBadge } from '../../../services/enquiry/enquiry-stage';
import { EnquiryService } from '../../../services/enquiry/enquiry.service';
import { dayOf, initialsOf } from '../../../services/members/member-status';
import { toDateOnly } from '../../../services/members/membership-dates';
import { goals, IEnquiry, ISaveEnquiry, sources } from '../../dataModels/models/IEnquiry';
import { NextStepComponent, nextStepForm } from '../shared/next-step/next-step.component';
import { problemText } from '../../../services/server-problem';

const text = (...validators: any[]) => new FormControl('', { nonNullable: true, validators });

/** Write down who asked about the gym, and see everybody who did. */
@Component({
  selector: 'app-enquiry',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DatePipe, NextStepComponent],
  providers: [EnquiryList],
  templateUrl: './enquiry.component.html',
  styleUrl: './enquiry.component.scss'
})
export class EnquiryComponent implements OnInit {
  readonly list = inject(EnquiryList);
  private readonly enquiryService = inject(EnquiryService);
  private readonly toastr = inject(ToastrService);
  private readonly top = viewChild.required<ElementRef<HTMLElement>>('top');

  readonly goals = goals;
  readonly sources = sources;
  readonly stages = enquiryStages;
  readonly stageOf = enquiryStage;
  readonly badge = stageBadge;
  readonly dayOf = dayOf;
  readonly initialsOf = initialsOf;

  readonly form = new FormGroup({
    firstName: text(Validators.required),
    lastName: text(),
    contactNumber: text(Validators.required, Validators.pattern(/^\d{7,15}$/)),
    email: text(Validators.email),
    gender: text(),
    goal: text(),
    packageId: new FormControl<number | null>(null),
    source: new FormControl<string>('Walk-in', { nonNullable: true }),
    note: text(),
    next: nextStepForm(),
  });
  readonly busy = signal(false);
  /** The enquiry being changed. Empty while a new one is written down. */
  readonly editing = signal<IEnquiry | null>(null);
  readonly packages = computed(() => this.list.packages().filter(p => p.isActive || p.id === this.editing()?.packageId));

  private readonly phone = toSignal(this.form.controls.contactNumber.valueChanges, { initialValue: '' });
  /** An earlier enquiry with the same phone number. */
  readonly known = computed(() => this.phone().length < 7 ? undefined
    : this.list.enquiries().find(e => String(e.contactNumber) === this.phone() && e.enquiryId !== this.editing()?.enquiryId));

  readonly search = signal('');
  readonly stage = signal<EnquiryStage | null>(null);
  readonly counts = computed(() => Object.fromEntries(enquiryStages.map(stage =>
    [stage, this.list.enquiries().filter(e => enquiryStage(e) === stage).length])) as Record<EnquiryStage, number>);
  /** The newest first. */
  readonly shown = computed(() => this.list.enquiries()
    .filter(e => (!this.search().trim() || matchesEnquiry(e, this.search())) && (!this.stage() || enquiryStage(e) === this.stage()))
    .sort((a, b) => dayOf(b.date).localeCompare(dayOf(a.date)) || b.enquiryId - a.enquiryId));

  ngOnInit(): void {
    this.list.load();
  }

  isWrong(field: 'firstName' | 'contactNumber' | 'email'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  edit(enquiry: IEnquiry): void {
    this.clear();
    this.editing.set(enquiry);
    this.form.patchValue({ ...enquiry, contactNumber: String(enquiry.contactNumber) });
    this.form.controls.next.disable();
    this.top().nativeElement.scrollIntoView({ behavior: 'smooth' });
  }

  clear(): void {
    this.editing.set(null);
    this.form.reset();
    this.form.controls.next.enable();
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
    const { next, ...value } = this.form.getRawValue();
    const editing = this.editing();
    const enquiry: ISaveEnquiry = {
      EnquiryId: editing?.enquiryId ?? 0,
      FirstName: value.firstName.trim(),
      LastName: value.lastName.trim(),
      ContactNumber: Number(value.contactNumber),
      Email: value.email.trim(),
      Gender: value.gender,
      Goal: value.goal,
      Source: value.source,
      PackageId: value.packageId,
      Note: value.note.trim(),
      ...(editing ? {} : { NextType: next.type, NextDate: toDateOnly(next.date)! }),
    };
    this.busy.set(true);
    (editing ? this.enquiryService.update(enquiry) : this.enquiryService.add(enquiry))
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(editing ? 'Enquiry changed' : 'Enquiry saved');
          this.clear();
          this.list.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The enquiry could not be saved')),
      });
  }
}

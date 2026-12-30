import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { UserRegstrationService } from '../../../services/userRegistration/user-regstration.service';
import { ToastrService } from 'ngx-toastr';
import { IRegistration, IuserRegistrationDropDowns } from '../../dataModels/models/Registration';
import { PaymentMethod, paymentMethods } from '../../dataModels/models/IPayment';
import { HttpErrorResponse } from '@angular/common/http';
import { IDeActivatedComponent } from '../../account/guards/Interface/IdeActivatedGuard';
import { finalize, Observable, of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { membershipEnd, toDateOnly } from '../../../services/members/membership-dates';
import { dayMonthDates } from '../shared/day-month-date-adapter';

/** Rules that compare two fields. */
function membershipRules(form: AbstractControl): ValidationErrors | null {
  const { startMembership, endMembership, fees, pendingFees, pendingAmtPayingDate } = form.value;
  const errors: ValidationErrors = {};
  if (startMembership && endMembership && endMembership < startMembership) {
    errors['endBeforeStart'] = true;
  }
  if (Number(pendingFees) > Number(fees)) {
    errors['pendingTooHigh'] = true;
  }
  if (Number(pendingFees) > 0 && !pendingAmtPayingDate) {
    errors['pendingDateMissing'] = true;
  }
  return Object.keys(errors).length ? errors : null;
}

@Component({
  selector: 'app-user-registration',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatRadioModule,
    CommonModule,
    RouterLink,
  ],
  providers: [dayMonthDates],
  templateUrl: './user-registration.component.html',
  styleUrl: './user-registration.component.scss',
})
export class UserRegistrationComponent implements OnInit,IDeActivatedComponent {
  
  newUserRegistrationForm = new FormGroup({
    userName: new FormControl('', Validators.required),
    userLastName: new FormControl<string>('', Validators.required),
    dateOfBirth: new FormControl<Date | null>(null, Validators.required),
    gender: new FormControl(''),
    height: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    weight: new FormControl<number | null>(null, Validators.min(1)),
    address: new FormControl(''),
    city: new FormControl(''),
    contactNumber: new FormControl('', [Validators.required, Validators.pattern(/^\d{7,15}$/)]),
    userEmail: new FormControl('', [Validators.required, Validators.email]),
    packageId: new FormControl<number | null>(null, Validators.required),
    startMembership: new FormControl<Date | null>(null, Validators.required),
    endMembership: new FormControl<Date | null>(null, Validators.required),
    fees: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    paymentMethod: new FormControl<PaymentMethod>('Cash', { nonNullable: true }),
    pendingFees: new FormControl<number | null>(null, Validators.min(0)),
    pendingAmtPayingDate: new FormControl<Date | null>(null),
    // uploadImage : new FormControl(''),
  }, { validators: membershipRules });

  constructor(
    private userService: UserRegstrationService,
    private toasterService: ToastrService
  ) {
    const { packageId, startMembership } = this.newUserRegistrationForm.controls;
    packageId.valueChanges.pipe(takeUntilDestroyed()).subscribe(id => {
      const chosen = this.findPackage(id);
      if (chosen) {
        this.newUserRegistrationForm.controls.fees.setValue(chosen.fee);
        this.fillEndDate(chosen, startMembership.value);
      }
    });
    startMembership.valueChanges.pipe(takeUntilDestroyed()).subscribe(start =>
      this.fillEndDate(this.findPackage(packageId.value), start));
  }

  readonly methods = paymentMethods;
  readonly today = new Date();
  readonly busy = signal(false);
  readonly packagesLoaded = signal(false);
  myObservable$ : Observable<number>=of(42);
  myPromise : Promise<string> =Promise.resolve("This is My string");

  users: IuserRegistrationDropDowns[] = [];
  selectedImage: string | ArrayBuffer | null = 'assets/Default_Image.png';
  imageFile: File | null = null;  // Holds the selected image file

  onFileSelected(event: any): void {
    const file = event.target.files[0];  // Get the selected file
    if (file) {
      this.imageFile = file;

      // Preview the selected image
      const reader = new FileReader();
      reader.onload = (e) => {
        this.selectedImage = e.target?.result;  // Set the image preview
      };
      reader.readAsDataURL(file);  // Read the file as a Data URL
    }
  }

  uploadImage(): void {
    if (this.imageFile) {
      const formData = new FormData();
      formData.append('image', this.imageFile);
    }
  }

  ngOnInit(){
    this.GetDropDownValues();
  }

  /** True when a field should show its error: after leaving it, or after pressing Save. */
  isWrong(field: keyof typeof this.newUserRegistrationForm.controls): boolean {
    const control = this.newUserRegistrationForm.controls[field];
    return control.invalid && control.touched;
  }

  SaveDetails(){
    if (this.busy()) {
      return;
    }
    if (this.newUserRegistrationForm.invalid) {
      this.newUserRegistrationForm.markAllAsTouched();
      this.toasterService.error('Please fill in the required fields');
      return;
    }

    const form = this.newUserRegistrationForm.getRawValue();
    const chosen = this.findPackage(form.packageId)!;
    const users: IRegistration = {
      UserId: 0,
      FirstName: form.userName!,
      LastName: form.userLastName!,
      DateOfBirth: toDateOnly(form.dateOfBirth),
      Gender: form.gender ?? '',
      Height: Number(form.height),
      Weight: Number(form.weight),
      Address: form.address ?? '',
      City: form.city ?? '',
      ContactNumber: Number(form.contactNumber),
      Email: form.userEmail!,
      PackageType: chosen.packageType,
      PackageId: chosen.id,
      StartDate: toDateOnly(form.startMembership),
      EndDate: toDateOnly(form.endMembership),
      Fees: Number(form.fees),
      RemainingAmount: Number(form.pendingFees),
      RemaingAmtPayDate: Number(form.pendingFees) > 0 ? toDateOnly(form.pendingAmtPayingDate) : null,
      PaymentMethod: form.paymentMethod,
      // Photo: form.uploadImage!,
      // No trainer yet: these are set when the Personal Training page is built.
      PTDuration: 0,
      TrainerId: 0,
    };

    this.busy.set(true);
    this.userService.saveNewUser(users).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (result: IRegistration) => {
        this.toasterService.success('User registered successfully');
        this.resetForm();
      },
      error: (err: HttpErrorResponse) => {
        console.log(err.message);
        this.toasterService.error(err.message);
      },
      complete: () => {
        console.log('User registration completed');
      },
    });
  }

  GetDropDownValues(){
    this.userService
    .getUserRegistrationDropDowns()
    .subscribe({
      next:(result:IuserRegistrationDropDowns[])=>{
        this.users = result;
        this.packagesLoaded.set(true);
      },
      error: (err: HttpErrorResponse) => {
        console.log(err.message);
        this.toasterService.error('Failed to load dropdown values: ' + err.message);
      },
      complete: () => {
        this.toasterService.success('Dropdown values loaded successfully');
        console.log('Dropdown values loaded successfully');
      },
      
    })
  }
  
  resetForm(){
    this.newUserRegistrationForm.reset();
  }

  CanExit()
  {
    return !this.newUserRegistrationForm.dirty
      || confirm("You have unsaved changes do you want to navigate away");
  }

  private findPackage(id: number | null): IuserRegistrationDropDowns | undefined {
    return this.users.find(item => item.id === id);
  }

  private fillEndDate(chosen: IuserRegistrationDropDowns | undefined, start: Date | null): void {
    if (chosen && start) {
      this.newUserRegistrationForm.controls.endMembership.setValue(membershipEnd(start, chosen.duration));
    }
  }
}

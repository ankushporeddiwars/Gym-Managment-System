import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { EnquiryService } from '../../../services/enquiry/enquiry.service';
import { of, throwError } from 'rxjs';
import { MessageOffer } from '../../../services/messages/message-offer';
import { UserRegistrationComponent } from './user-registration.component';
import { UserRegstrationService } from '../../../services/userRegistration/user-regstration.service';
import { IRegistration, IuserRegistrationDropDowns } from '../../dataModels/models/Registration';

const packages: IuserRegistrationDropDowns[] = [
  { id: 4, package: 'Gym', packageType: 7, duration: 1, months: '1 Month', fee: 1000, isActive: 1 },
  { id: 9, package: 'Gym', packageType: 7, duration: 12, months: '12 Months', fee: 9000, isActive: 1 },
];

describe('UserRegistrationComponent', () => {
  let component: UserRegistrationComponent;
  let fixture: ComponentFixture<UserRegistrationComponent>;
  let userService: jasmine.SpyObj<UserRegstrationService>;
  let toastrService: jasmine.SpyObj<ToastrService>;
  let enquiryService: jasmine.SpyObj<EnquiryService>;
  let messageOffer: jasmine.SpyObj<MessageOffer>;

  beforeEach(async () => {
    userService = jasmine.createSpyObj('UserRegstrationService', ['saveNewUser', 'getUserRegistrationDropDowns']);
    enquiryService = jasmine.createSpyObj('EnquiryService', ['getEnquiries', 'markJoined']);
    messageOffer = jasmine.createSpyObj('MessageOffer', ['show']);
    enquiryService.markJoined.and.returnValue(of(null));
    toastrService = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    userService.getUserRegistrationDropDowns.and.returnValue(of(packages));
    userService.saveNewUser.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [UserRegistrationComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: UserRegstrationService, useValue: userService },
        { provide: ToastrService, useValue: toastrService },
        { provide: EnquiryService, useValue: enquiryService },
        { provide: MessageOffer, useValue: messageOffer },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserRegistrationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const fillValid = () => component.newUserRegistrationForm.patchValue({
    userName: 'John',
    userLastName: 'Doe',
    dateOfBirth: new Date(1990, 0, 1),
    height: 170,
    contactNumber: '1234567890',
    userEmail: 'john.doe@example.com',
    packageId: 9,
    startMembership: new Date(2026, 0, 1),
    paymentMethod: 'UPI',
    messages: true,
  });
  const saved = (): IRegistration => userService.saveNewUser.calls.mostRecent().args[0];

  it('fills in the fee and end date from the package', () => {
    fillValid();
    expect(component.newUserRegistrationForm.value.fees).toBe(9000);
    expect(component.newUserRegistrationForm.value.endMembership).toEqual(new Date(2026, 11, 31));
    component.newUserRegistrationForm.controls.packageId.setValue(4);
    expect(component.newUserRegistrationForm.value.fees).toBe(1000);
    expect(component.newUserRegistrationForm.value.endMembership).toEqual(new Date(2026, 0, 31));
  });

  it('keeps a changed fee when only the start date changes', () => {
    fillValid();
    component.newUserRegistrationForm.controls.fees.setValue(8500);
    component.newUserRegistrationForm.controls.startMembership.setValue(new Date(2026, 1, 1));
    expect(component.newUserRegistrationForm.value.fees).toBe(8500);
  });

  it('shows the packages as choices and fills in the card beside the form', () => {
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLInputElement>('.packs input')!.click();
    component.newUserRegistrationForm.patchValue({ userName: 'Asha', userLastName: 'Rao', pendingFees: 100 });
    fixture.detectChanges();
    expect(component.newUserRegistrationForm.value.packageId).toBe(component.users[0].id);
    const card = page.querySelector('app-membership-card')!.textContent!;
    expect(card).toContain('Asha Rao');
    expect(card).toContain(component.users[0].package);
    expect(component.paid).toBe(component.users[0].fee - 100);
  });

  it('fills in the enquiry it was opened from and closes that when saved', () => {
    enquiryService.getEnquiries.and.returnValue(of([{ enquiryId: 5, firstName: 'Asha', lastName: 'Rao', gender: 'F', contactNumber: 9000000001, email: 'a@example.com', packageId: 9, status: 'Open' }] as any[]));
    TestBed.inject(ActivatedRoute).snapshot = { queryParamMap: convertToParamMap({ enquiry: '5' }) } as any;
    component.GetDropDownValues();
    const form = component.newUserRegistrationForm;
    expect(form.value.userName).toBe('Asha');
    expect(form.value.contactNumber).toBe('9000000001');
    expect(form.value.packageId).toBe(9);
    expect(form.value.fees).toBeGreaterThan(0);
    fillValid();
    component.SaveDetails();
    expect(enquiryService.markJoined).toHaveBeenCalledOnceWith(5);
    expect(component.enquiry()).toBeNull();
  });

  it('has nothing to do with enquiries when opened from the menu', () => {
    fillValid();
    component.SaveDetails();
    expect(enquiryService.getEnquiries).not.toHaveBeenCalled();
    expect(enquiryService.markJoined).not.toHaveBeenCalled();
  });

  it('does not save when required fields are empty', () => {
    component.SaveDetails();
    expect(userService.saveNewUser).not.toHaveBeenCalled();
    expect(component.isWrong('packageId')).toBeTrue();
    expect(toastrService.error).toHaveBeenCalledWith('Please fill in the required fields');
  });

  it('saves the real package id and the chosen calendar days', () => {
    fillValid();
    component.SaveDetails();
    expect(saved().PackageId).toBe(9);
    expect(saved().PackageType).toBe(7);
    expect(saved().PaymentMethod).toBe('UPI');
    expect(JSON.stringify(saved().StartDate)).toBe('"2026-01-01T00:00:00.000Z"');
    expect(JSON.stringify(saved().EndDate)).toBe('"2026-12-31T00:00:00.000Z"');
    expect(saved().RemaingAmtPayDate).toBeNull();
    expect(toastrService.success).toHaveBeenCalledWith('User registered successfully');
    expect(component.newUserRegistrationForm.value.userName).toBeNull();
  });

  it('offers the welcome message only when the member agreed', () => {
    fillValid();
    component.newUserRegistrationForm.controls.messages.setValue(null);
    component.SaveDetails();
    expect(userService.saveNewUser).not.toHaveBeenCalled();
    component.newUserRegistrationForm.controls.messages.setValue(false);
    component.SaveDetails();
    expect(saved().MessagesOk).toBeFalse();
    expect(messageOffer.show).not.toHaveBeenCalled();
    fillValid();
    component.SaveDetails();
    expect(saved().MessagesOk).toBeTrue();
    expect(messageOffer.show).toHaveBeenCalledTimes(1);
    const [kind, isFor] = messageOffer.show.calls.mostRecent().args;
    expect(kind).toBe('Welcome');
    expect(isFor({ contactNumber: 1234567890 } as any)).toBeTrue();
    expect(isFor({ contactNumber: 9 } as any)).toBeFalse();
  });

  it('checks pending fees and dates against each other', () => {
    fillValid();
    const form = component.newUserRegistrationForm;
    form.patchValue({ pendingFees: 10000 });
    expect(form.hasError('pendingTooHigh')).toBeTrue();
    form.patchValue({ pendingFees: 500 });
    expect(form.hasError('pendingTooHigh')).toBeFalse();
    expect(form.hasError('pendingDateMissing')).toBeTrue();
    form.patchValue({ pendingAmtPayingDate: new Date(2026, 1, 1) });
    expect(form.valid).toBeTrue();
    form.patchValue({ endMembership: new Date(2025, 0, 1) });
    expect(form.hasError('endBeforeStart')).toBeTrue();
  });

  it('keeps the form when saving fails', () => {
    fillValid();
    userService.saveNewUser.and.returnValue(throwError(() => new Error('Save failed')));
    component.SaveDetails();
    expect(toastrService.error).toHaveBeenCalledWith('Save failed');
    expect(component.newUserRegistrationForm.value.userName).toBe('John');
    expect(component.busy()).toBeFalse();
  });

  it('shows an error when packages cannot be loaded', () => {
    userService.getUserRegistrationDropDowns.and.returnValue(throwError(() => new Error('Failed to load')));
    component.GetDropDownValues();
    expect(toastrService.error).toHaveBeenCalledWith('Failed to load dropdown values: Failed to load');
  });

  it('asks before leaving only when something was changed', () => {
    const ask = spyOn(window, 'confirm').and.returnValue(false);
    expect(component.CanExit()).toBeTrue();
    expect(ask).not.toHaveBeenCalled();
    component.newUserRegistrationForm.markAsDirty();
    expect(component.CanExit()).toBeFalse();
    component.resetForm();
    expect(component.CanExit()).toBeTrue();
  });

  it('previews a chosen picture', () => {
    const file = new File([''], 'test-image.jpg', { type: 'image/jpeg' });
    spyOn(FileReader.prototype, 'readAsDataURL').and.callFake(function (this: FileReader) {
      this.onload!({ target: { result: 'mock-data-url' } } as any);
    });
    component.onFileSelected({ target: { files: [file] } });
    expect(component.selectedImage).toBe('mock-data-url');
    expect(component.imageFile).toBe(file);
  });
});

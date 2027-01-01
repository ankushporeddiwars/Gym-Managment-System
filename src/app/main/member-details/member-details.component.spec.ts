import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { MemberDetailsComponent } from './member-details.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';
import { ServerProblem } from '../../../services/server-problem';

const member = {
  userId: 5, firstName: 'Asha', lastName: 'Rao', contactNumber: 9000000001, gender: 'F', address: '1 Road', city: 'Pune', email: 'a@example.com', height: 165.5, weight: 0,
  dateOfBirth: '1996-02-29', startDate: '2026-01-01', endDate: '2999-12-31', packageId: 1, remainingAmount: 0, messagesOk: true
};

describe('MemberDetailsComponent', () => {
  let fixture: ComponentFixture<MemberDetailsComponent>;
  let page: HTMLElement;
  let users: jasmine.SpyObj<AllUserService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let navigate: jasmine.Spy;

  const create = (userId = '5') => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { paramMap: of(convertToParamMap({ userId })) } });
    fixture = TestBed.createComponent(MemberDetailsComponent);
    page = fixture.nativeElement;
    navigate = spyOn(TestBed.inject(Router), 'navigate');
    fixture.detectChanges();
    fixture.detectChanges();
  };
  const input = (id: string) => page.querySelector<HTMLInputElement>('#' + id)!;
  const type = (id: string, value: string) => {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
  };
  const save = () => {
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    users = jasmine.createSpyObj('AllUserService', ['getAllUserDetails', 'updateDetails']);
    users.getAllUserDetails.and.returnValue(of([member]));
    users.updateDetails.and.returnValue(of(member));
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [MemberDetailsComponent],
      providers: [provideNoopAnimations(), provideRouter([]), { provide: AllUserService, useValue: users }, { provide: ToastrService, useValue: toastr },
        { provide: PackageService, useValue: { getPackages: () => of([]) } }, { provide: ActivatedRoute, useValue: {} }]
    });
  });

  it('is filled in, and saves what was corrected', () => {
    create();
    expect(input('firstName').value).toBe('Asha');
    expect(input('dateOfBirth').value).toBe('29/02/1996');
    type('contactNumber', '9000000009');
    type('firstName', ' Aisha ');
    save();
    expect(users.updateDetails).toHaveBeenCalledOnceWith(5, {
      FirstName: 'Aisha', LastName: 'Rao', ContactNumber: 9000000009, Gender: 'F', Address: '1 Road', City: 'Pune', Email: 'a@example.com', Height: 165.5, Weight: 0,
      DateOfBirth: '1996-02-29', MessagesOk: true
    });
    expect(navigate).toHaveBeenCalledOnceWith(['/main/allUsers']);
  });

  it('does not save a wrong phone number or an empty name', () => {
    create();
    type('contactNumber', '12ab');
    type('lastName', ' ');
    save();
    expect(users.updateDetails).not.toHaveBeenCalled();
    expect(page.querySelectorAll('.field-error').length).toBe(2);
  });

  it('shows the reason of the server and stays', () => {
    users.updateDetails.and.returnValue(throwError(() => new ServerProblem('This does not exist any more.')));
    create();
    save();
    expect(toastr.error).toHaveBeenCalledOnceWith('This does not exist any more.');
    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.componentInstance.busy()).toBeFalse();
  });

  it('says when there is no such member', () => {
    create('7');
    expect(page.textContent).toContain('There is no member with ID 7');
    expect(page.querySelector('form')).toBeNull();
  });
});

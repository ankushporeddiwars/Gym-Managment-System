import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { EnquiryService } from '../../../services/enquiry/enquiry.service';
import { PackageService } from '../../../services/package/package.service';
import { EnquiryComponent } from './enquiry.component';

const base = { lastName: '', email: '', gender: '', goal: '', source: 'Friend', note: '', followUps: [], nextType: 'Call', nextDate: '2026-02-01', status: 'Open' };
const enquiries = [
  { ...base, enquiryId: 1, firstName: 'Ravi', contactNumber: 9000000001, packageId: 5, date: '2026-01-01' },
  { ...base, enquiryId: 2, firstName: 'Asha', contactNumber: 9000000002, packageId: null, date: '2026-01-05', status: 'Lost', nextType: null, nextDate: null },
] as any[];

describe('EnquiryComponent', () => {
  let fixture: ComponentFixture<EnquiryComponent>;
  let component: EnquiryComponent;
  let page: HTMLElement;
  let service: jasmine.SpyObj<EnquiryService>;
  const rows = () => Array.from(page.querySelectorAll('tbody tr')).map(row => row.textContent!);

  beforeEach(() => {
    service = jasmine.createSpyObj('EnquiryService', ['getEnquiries', 'add', 'update']);
    service.getEnquiries.and.returnValue(of(enquiries));
    service.add.and.returnValue(of({}));
    service.update.and.returnValue(of({}));
    TestBed.configureTestingModule({
      imports: [EnquiryComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: EnquiryService, useValue: service },
        { provide: PackageService, useValue: { getPackages: () => of([{ id: 5, package: 'Gym', months: '1 Month', fee: 10, isActive: 0 }, { id: 6, package: 'Yoga', months: '1 Month', fee: 10, isActive: 1 }]) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    fixture = TestBed.createComponent(EnquiryComponent);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    fixture.detectChanges();
    fixture.detectChanges();
  });

  it('lists the newest enquiry first and filters by stage', () => {
    expect(rows().length).toBe(2);
    expect(rows()[0]).toContain('Asha');
    expect(rows()[1]).toContain('Gym (1 Month)');
    const pills = Array.from(page.querySelectorAll('.pills label'));
    expect(pills.map(p => p.textContent!.trim())).toEqual(['All 2', 'New 1', 'Lost 1']);
    pills[1].querySelector('input')!.click();
    fixture.detectChanges();
    expect(rows().length).toBe(1);
    expect(rows()[0]).toContain('Ravi');
  });

  it('needs a name and a phone number', () => {
    component.save();
    expect(service.add).not.toHaveBeenCalled();
    expect(component.isWrong('firstName')).toBeTrue();
    expect(component.isWrong('contactNumber')).toBeTrue();
    expect(component.isWrong('email')).toBeFalse();
  });

  it('saves an enquiry with the first follow up', () => {
    component.form.patchValue({ firstName: ' Meera ', contactNumber: '9000000009', packageId: 6, next: { type: 'Visit', date: new Date(2999, 0, 5) } });
    component.save();
    const sent = service.add.calls.mostRecent().args[0];
    expect(sent.FirstName).toBe('Meera');
    expect(sent.ContactNumber).toBe(9000000009);
    expect(sent.PackageId).toBe(6);
    expect(sent.Source).toBe('Walk-in');
    expect(sent.NextType).toBe('Visit');
    expect(sent.NextDate!.toISOString()).toBe('2999-01-05T00:00:00.000Z');
    expect(component.form.value.firstName).toBe('');
    expect(service.getEnquiries).toHaveBeenCalledTimes(2);
  });

  it('points to an earlier enquiry with the same phone number', () => {
    component.form.patchValue({ contactNumber: '9000000002' });
    fixture.detectChanges();
    expect(page.querySelector('#known')!.textContent).toContain('Asha');
    expect(page.querySelector('#known a')!.getAttribute('href')).toBe('/main/followUps/2');
  });

  it('changes an enquiry without touching its follow ups', () => {
    component.edit(enquiries[1]);
    fixture.detectChanges();
    expect(page.querySelector('app-next-step')).toBeNull();
    expect(component.known()).toBeUndefined();
    component.form.patchValue({ goal: 'Stay fit' });
    component.save();
    const sent = service.update.calls.mostRecent().args[0];
    expect(sent.EnquiryId).toBe(2);
    expect(sent.Goal).toBe('Stay fit');
    expect('NextDate' in sent).toBeFalse();
    expect(component.editing()).toBeNull();
    expect(component.form.controls.next.enabled).toBeTrue();
  });

  it('keeps a package that is no longer offered while editing', () => {
    expect(component.packages().map(p => p.id)).toEqual([6]);
    component.edit(enquiries[0]);
    expect(component.packages().map(p => p.id)).toEqual([5, 6]);
  });

  it('keeps what was typed when saving fails', () => {
    service.add.and.returnValue(throwError(() => new Error('x')));
    component.form.patchValue({ firstName: 'Meera', contactNumber: '9000000009' });
    component.save();
    expect(component.form.value.firstName).toBe('Meera');
    expect(component.busy()).toBeFalse();
  });
});

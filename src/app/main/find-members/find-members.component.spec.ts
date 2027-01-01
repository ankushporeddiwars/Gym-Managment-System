import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { FindMembersComponent } from './find-members.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';

const members = [
  { userId: 1, firstName: 'Ravi', lastName: 'Shah', packageId: 5, remainingAmount: 100, startDate: '2020-01-01', endDate: '2020-12-31T00:00:00' },
  { userId: 2, firstName: 'Asha', lastName: 'Rao', packageId: 6, remainingAmount: 0, startDate: '2020-01-01', endDate: '2999-12-31T00:00:00' },
];

describe('FindMembersComponent', () => {
  let component: FindMembersComponent;
  const ids = () => component.found().map(m => m.userId);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FindMembersComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
      ]
    });
    const fixture = TestBed.createComponent(FindMembersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists nobody until a filter is used, and again after clearing', () => {
    expect(ids()).toEqual([]);
    component.form.patchValue({ text: 'a' });
    expect(ids()).toEqual([1, 2]);
    component.form.reset();
    expect(ids()).toEqual([]);
  });

  it('applies each filter', () => {
    const only = (filter: Parameters<typeof component.form.patchValue>[0]) => {
      component.form.reset();
      component.form.patchValue(filter);
      return ids();
    };
    expect(only({ text: 'rao' })).toEqual([2]);
    expect(only({ status: 'Expired' })).toEqual([1]);
    expect(only({ packageId: 6 })).toEqual([2]);
    expect(only({ pendingOnly: true })).toEqual([1]);
    expect(only({ endFrom: '2020-12-31', endTo: '2020-12-31' })).toEqual([1]);
    expect(only({ endFrom: '2021-01-01' })).toEqual([2]);
    expect(only({ status: 'Expired', packageId: 6 })).toEqual([]);
  });
});

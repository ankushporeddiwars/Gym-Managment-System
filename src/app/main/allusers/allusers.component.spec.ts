import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AllusersComponent } from './allusers.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';

const members = [
  { userId: 1, firstName: 'Ravi', lastName: 'Shah', city: 'Mumbai', packageId: 5, startDate: '2020-01-01', endDate: '2020-12-31' },
  { userId: 2, firstName: 'asha', lastName: 'Rao', city: 'Pune', startDate: '2020-01-01', endDate: '2999-12-31' },
];

describe('AllusersComponent', () => {
  let fixture: ComponentFixture<AllusersComponent>;
  let page: HTMLElement;
  let users: jasmine.SpyObj<AllUserService>;
  let packages: jasmine.SpyObj<PackageService>;

  const create = () => {
    fixture = TestBed.createComponent(AllusersComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    fixture.detectChanges();
  };
  const rows = () => Array.from(page.querySelectorAll('tr[mat-row]')).map(r => r.textContent!);

  beforeEach(() => {
    users = jasmine.createSpyObj('AllUserService', ['getAllUserDetails']);
    packages = jasmine.createSpyObj('PackageService', ['getPackages']);
    users.getAllUserDetails.and.returnValue(of(members));
    packages.getPackages.and.returnValue(of([{ id: 5, package: 'Gym', duration: 12, months: '12 Months', fee: 1, isActive: 0 }]));
    TestBed.configureTestingModule({
      imports: [AllusersComponent],
      providers: [provideNoopAnimations(), provideRouter([]), { provide: AllUserService, useValue: users }, { provide: PackageService, useValue: packages }]
    });
  });

  it('shows members with package and status', () => {
    create();
    expect(rows().length).toBe(2);
    expect(rows()[0]).toContain('Gym (12 Months)');
    expect(rows()[0]).toContain('31/12/2020');
    expect(rows()[0]).toContain('Expired');
    expect(rows()[1]).toContain('Active');
    expect(Array.from(page.querySelectorAll('td a')).map(a => a.getAttribute('href'))).toEqual(['/main/allUsers/1', '/main/allUsers/2']);
  });

  it('searches', () => {
    create();
    fixture.componentInstance.search.set('pune');
    fixture.detectChanges();
    fixture.detectChanges();
    expect(rows().length).toBe(1);
    expect(page.textContent).toContain('1 of 2 members');
  });

  it('filters by status', () => {
    create();
    const pills = Array.from(page.querySelectorAll('.by-status label'));
    expect(pills.map(p => p.textContent!.trim())).toEqual(['All 2', 'Active 1', 'Expired 1']);
    pills[2].querySelector('input')!.click();
    fixture.detectChanges();
    fixture.detectChanges();
    expect(rows().length).toBe(1);
    expect(rows()[0]).toContain('Ravi');
  });

  it('sorts by name, ignoring capitals', () => {
    create();
    page.querySelector<HTMLElement>('th.mat-column-name .mat-sort-header-container')!.click();
    fixture.detectChanges();
    expect(rows()[0]).toContain('asha');
  });

  it('still lists members when packages fail', () => {
    packages.getPackages.and.returnValue(throwError(() => new Error('x')));
    create();
    expect(rows().length).toBe(2);
  });

  it('offers another try when members fail', () => {
    users.getAllUserDetails.and.returnValue(throwError(() => new Error('x')));
    create();
    expect(page.textContent).toContain('could not be loaded');
    users.getAllUserDetails.and.returnValue(of(members));
    page.querySelector('button')!.click();
    fixture.detectChanges();
    fixture.detectChanges();
    expect(rows().length).toBe(2);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';

import { PackageComponent } from './package.component';
import { IPackage } from '../../../../dataModels/models/IPackage';

const gym: IPackage = { id: 1, package: 'Gym', duration: 1, months: '1 Month', fee: 1000, isActive: 1 };

describe('PackageComponent', () => {
  let fixture: ComponentFixture<PackageComponent>;
  let component: PackageComponent;
  let http: HttpTestingController;

  const answerList = (list: IPackage[]) => {
    http.expectOne(r => r.method === 'GET' && r.url.endsWith('api/Package')).flush(list);
    fixture.detectChanges();
  };
  const fill = (name: string, duration: number, fee: number) =>
    component.form.setValue({ package: name, duration, fee, isActive: true });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PackageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideToastr()]
    }).compileComponents();

    fixture = TestBed.createComponent(PackageComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    answerList([gym]);
  });

  afterEach(() => http.verify());

  it('lists the packages', () => {
    const row = fixture.nativeElement.querySelector('tbody tr').textContent;
    expect(row).toContain('Gym');
    expect(row).toContain('₹1,000');
  });

  it('does not save an incomplete or invalid package', () => {
    component.save();
    fill('Yoga', 1.5, 500);
    component.save();
    fill('   ', 1, 500);
    component.save();
    fill('Yoga', 1, -5);
    component.save();
    expect(component.isWrong('fee')).toBeTrue();
  });

  it('adds a package', () => {
    fill(' Yoga ', 3, 2500);
    component.save();
    const request = http.expectOne(r => r.method === 'POST');
    expect(request.request.body).toEqual({ id: 0, package: 'Yoga', duration: 3, months: '3 Months', fee: 2500, isActive: 1 });
    request.flush({});
    answerList([gym]);
    expect(component.form.value.package).toBe('');
  });

  it('refuses the same name and duration twice', () => {
    fill('gym', 1, 900);
    component.save();
    expect(component.busy()).toBeFalse();
  });

  it('updates the package being edited', () => {
    component.edit(gym);
    component.form.controls.fee.setValue(1200);
    component.save();
    const request = http.expectOne(r => r.method === 'PUT' && r.url.endsWith('api/Package/1'));
    expect(request.request.body.fee).toBe(1200);
    request.flush({});
    answerList([gym]);
    expect(component.editing()).toBeNull();
  });

  it('deactivates a package', () => {
    component.toggleActive(gym);
    const request = http.expectOne(r => r.method === 'PUT');
    expect(request.request.body.isActive).toBe(0);
    request.flush({});
    answerList([gym]);
  });

  it('deletes only after confirmation', () => {
    const answer = (confirmed: boolean) => ({ componentInstance: {}, afterClosed: () => of(confirmed) }) as any;
    const open = spyOn(fixture.debugElement.injector.get(MatDialog), 'open').and.returnValue(answer(false));
    component.remove(gym);
    http.expectNone(r => r.method === 'DELETE');
    open.and.returnValue(answer(true));
    component.remove(gym);
    http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('api/Package/1')).flush(null);
    answerList([]);
  });
});

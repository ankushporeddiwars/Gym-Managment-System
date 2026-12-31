import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { By } from '@angular/platform-browser';
import { CollectionPanelComponent } from './collection-panel/collection-panel.component';
import { DashboardComponent } from './dashboard.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';
import { PaymentService } from '../../../services/payment/payment.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { shortRupees } from '../shared/barbell-chart/barbell-chart.component';

describe('DashboardComponent', () => {
  const day = (days: number) => toDay(addDays(new Date(), days));
  const members = [
    { userId: 1, firstName: 'Asha', startDate: day(-50), endDate: day(100), packageId: 1, remainingAmount: 500, remaingAmtPayDate: day(-1) },
    { userId: 2, firstName: 'Ravi', startDate: day(-50), endDate: day(1), packageId: 1, remainingAmount: 0 },
    ...[3, 4, 5, 6, 7, 8].map(userId => ({ userId, firstName: 'Old' + userId, startDate: day(-90), endDate: day(-userId), packageId: 1, remainingAmount: 0 })),
  ];
  const payments = [{ id: 1, date: day(0), amount: 1000 }, { id: 2, date: day(-800), amount: 700 }];
  let fixture: ComponentFixture<DashboardComponent>;
  let page: HTMLElement;

  const open = (memberAnswer: any = of(members), paymentAnswer: any = of(payments)) => {
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AllUserService, useValue: { getAllUserDetails: () => memberAnswer } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: PaymentService, useValue: { getPayments: () => paymentAnswer } },
      ]
    });
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    page = fixture.nativeElement;
  };
  const text = (selector: string) => page.querySelector(selector)!.textContent!.replace(/\s+/g, ' ').trim();
  const buttons = (selector: string) => Array.from(page.querySelectorAll<HTMLElement>(selector));

  it('shows what to follow up today', () => {
    open();
    expect(text('.follow')).toContain('₹500 due from 1 member');
    expect(text('.follow')).toContain('1 expires in the next 7 days');
    expect(text('.follow')).toContain('6 members left in the last 30 days');
    expect(text('.pending')).toContain('Overdue since');
  });

  it('gives every member a locker and lights up the picked status', () => {
    open();
    expect(page.querySelectorAll('.door').length).toBe(8);
    const expired = buttons('.chip').find(chip => chip.textContent!.includes('Expired'))!;
    expired.click();
    fixture.detectChanges();
    expect(page.querySelectorAll('.door:not(.dim)').length).toBe(6);
    expect(text('.picked')).toContain('Old3');
    expired.click();
    fixture.detectChanges();
    expect(page.querySelectorAll('.door.dim').length).toBe(0);
  });

  it('compares this month with the one before', () => {
    open();
    expect(text('.story')).toMatch(/has brought in ₹1,000 so far, ₹1,000 more than/);
  });

  it('opens WhatsApp with the number and a text, sending nothing itself', () => {
    open(of([{ ...members[1], contactNumber: 9000000002 }]));
    const link = page.querySelector<HTMLAnchorElement>('.expiring .chat')!;
    expect(link.href).toContain('https://wa.me/919000000002?text=Hi%20Ravi');
    expect(link.target).toBe('_blank');
  });

  it('switches between monthly, yearly and custom collection', () => {
    open();
    const component: CollectionPanelComponent = fixture.debugElement.query(By.directive(CollectionPanelComponent)).componentInstance;
    expect(page.querySelectorAll('app-barbell-chart .slot').length).toBe(12);
    expect(page.querySelectorAll('app-barbell-chart .current').length).toBe(1);
    component.period.set('yearly');
    fixture.detectChanges();
    expect(component.collected()).toBe(1700);
    component.period.set('custom');
    component.showLastDays(7);
    fixture.detectChanges();
    expect(page.querySelectorAll('app-barbell-chart .slot').length).toBe(7);
    expect(component.collected()).toBe(1000);
    component.from.set('');
    fixture.detectChanges();
    expect(page.querySelector('.money')!.textContent).toContain('Choose a first day');
  });

  it('shows the last to leave first, and all on request', () => {
    open();
    const names = () => Array.from(page.querySelectorAll('.inactive li b')).map(e => e.textContent!.trim());
    expect(names()).toEqual(['Old3', 'Old4', 'Old5', 'Old6', 'Old7']);
    page.querySelector<HTMLElement>('.inactive .more')!.click();
    fixture.detectChanges();
    expect(names().length).toBe(6);
  });

  it('keeps the member part when payments fail, and the other way round', () => {
    open(of(members), throwError(() => new Error('x')));
    expect(page.textContent).toContain('8 members, one locker each');
    expect(page.textContent).toContain('Payments could not be loaded');
    TestBed.resetTestingModule();
    open(throwError(() => new Error('x')));
    expect(page.textContent).toContain('Members could not be loaded');
    expect(page.querySelector('app-barbell-chart')).not.toBeNull();
  });

  it('shortens rupees', () => {
    expect([500, 2500, 250000, 10000000].map(shortRupees)).toEqual(['₹500', '₹2.5k', '₹2.5L', '₹1Cr']);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { ClassService } from '../../../services/classes/class.service';
import { ClassScheduleComponent } from './class-schedule.component';

const yoga = { classId: 1, name: 'Yoga', trainer: 'Priya', room: 'Studio', days: [1, 3], start: '18:00', minutes: 60, capacity: 2 };
// 7 January 2999 is a Monday
const bookings = [{ bookingId: 1, classId: 1, date: '2999-01-07', userId: 1, memberName: 'Asha' }];

describe('Class schedule', () => {
  let service: jasmine.SpyObj<ClassService>;
  let open: jasmine.Spy;
  let answer: boolean;
  let fixture: ComponentFixture<ClassScheduleComponent>;
  let page: HTMLElement;
  let component: ClassScheduleComponent;

  beforeEach(() => {
    service = jasmine.createSpyObj('ClassService', ['getClasses', 'getBookings', 'add', 'update', 'remove']);
    service.getClasses.and.returnValue(of([yoga]));
    service.getBookings.and.returnValue(of(bookings));
    [service.add, service.update, service.remove].forEach(s => s.and.returnValue(of({})));
    open = jasmine.createSpy().and.callFake(() => ({ componentInstance: {}, afterClosed: () => of(answer) }));
    TestBed.configureTestingModule({
      providers: [
        { provide: ClassService, useValue: service },
        { provide: MatDialog, useValue: { open } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    fixture = TestBed.createComponent(ClassScheduleComponent);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    fixture.detectChanges();
    fixture.detectChanges();
  });

  const fill = (change: object) => {
    component.form.patchValue({ name: ' Zumba ', days: [2], start: '18:30', minutes: 45, capacity: 10, ...change });
    fixture.detectChanges();
  };

  it('shows a class on each of its days', () => {
    const days = Array.from(page.querySelectorAll('.week > section')).map(day => day.querySelectorAll('.slot').length);
    expect(days).toEqual([1, 0, 1, 0, 0, 0, 0]);
    expect(page.querySelector('.slot')!.textContent).toContain('18:00 – 19:00');
  });

  it('adds a class on the day whose button was pressed', () => {
    page.querySelectorAll<HTMLButtonElement>('.plus')[1].click();
    fixture.detectChanges();
    expect(component.form.value.days).toEqual([2]);
    component.save();
    expect(service.add).not.toHaveBeenCalled();
    fill({});
    component.save();
    expect(service.add).toHaveBeenCalledOnceWith({ ClassId: 0, Name: 'Zumba', Trainer: '', Room: '', Days: [2], Start: '18:30', Minutes: 45, Capacity: 10 });
    expect(component.open()).toBeFalse();
  });

  it('refuses a room that is taken and a class that ends after midnight', () => {
    component.add();
    fill({ days: [1], room: 'Studio' });
    expect(page.querySelector('form')!.textContent).toContain('Studio is taken by Yoga on Monday');
    fill({ days: [1], room: 'Hall', start: '23:45' });
    expect(page.querySelector('form')!.textContent).toContain('end by midnight');
    component.save();
    expect(service.add).not.toHaveBeenCalled();
  });

  it('asks before a change that removes bookings', () => {
    page.querySelector<HTMLButtonElement>('.slot')!.click();
    fixture.detectChanges();
    component.toggle(1);
    answer = false;
    component.save();
    expect(open).toHaveBeenCalledTimes(1);
    expect(service.update).not.toHaveBeenCalled();
    answer = true;
    component.save();
    expect(service.update.calls.mostRecent().args[0].Days).toEqual([3]);
  });

  it('asks before it deletes a class', () => {
    component.edit(yoga);
    answer = false;
    component.remove();
    expect(service.remove).not.toHaveBeenCalled();
    answer = true;
    component.remove();
    expect(service.remove).toHaveBeenCalledOnceWith(1);
  });
});

import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { DietService } from '../../../services/diets/diet.service';
import { toDay } from '../../../services/members/member-status';
import { PackageService } from '../../../services/package/package.service';
import { PlanMembersComponent } from '../shared/plan-members/plan-members.component';
import { DietFormComponent } from './diet-form/diet-form.component';
import { DietComponent } from './diet/diet.component';
import { DietsComponent } from './diets.component';

const oats = { food: 'Oats', amount: '60 g', calories: 230, protein: 8 };
const eggs = { food: 'Eggs', amount: '3', calories: 0, protein: 0 };
const diets = [
  { dietId: 1, name: 'Light', goal: 'Lose weight', foodType: 'Vegetarian', note: 'Drink water', meals: [{ name: 'Breakfast', time: '08:00', items: [oats] }, { name: 'Dinner', time: '20:00', items: [oats] }] },
  { dietId: 2, name: 'Mass', goal: 'Build muscle', foodType: 'With eggs', note: '', meals: [{ name: 'Breakfast', time: '08:00', items: [oats, eggs] }] },
];
const assignments = [{ assignmentId: 7, dietId: 1, userId: 1, memberName: 'M1 Rao', startDate: '2026-01-01' }];
const members = [1, 2].map(userId => ({ userId, firstName: `M${userId}`, lastName: 'Rao', contactNumber: 9000000000 + userId, startDate: '2020-01-01', endDate: '2999-12-31' })) as any[];

describe('Diet plans', () => {
  let service: jasmine.SpyObj<DietService>;
  let navigate: jasmine.Spy;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('DietService', ['getDiets', 'add', 'update', 'remove', 'getAssignments', 'assign', 'unassign']);
    service.getDiets.and.returnValue(of(diets));
    service.getAssignments.and.returnValue(of(assignments));
    [service.update, service.remove, service.assign, service.unassign].forEach(s => s.and.returnValue(of(null)));
    service.add.and.returnValue(of({ dietId: 9 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DietService, useValue: service },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  const open = <T>(type: new (...args: any[]) => T, params: object = {}, query: object = {}) => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { paramMap: of(convertToParamMap(params)), queryParamMap: of(convertToParamMap(query)), snapshot: {} }
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };

  describe('overview', () => {
    it('shows the plans with their totals, by kind of food', () => {
      const { page, component, fixture } = open(DietsComponent);
      expect(page.querySelector('.cards a')!.textContent).toContain('460 kcal');
      expect(page.querySelector('.cards a')!.textContent).toContain('2 meals, 1 member');
      component.foodType.set('With eggs');
      fixture.detectChanges();
      expect(Array.from(page.querySelectorAll('.cards h2')).map(h => h.textContent)).toEqual(['Mass']);
    });

    it('takes a plan away from a member', () => {
      const { page, component, fixture } = open(DietsComponent);
      component.showMembers.set(true);
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('tbody .btn-danger')!.click();
      fixture.detectChanges();
      expect(service.unassign).toHaveBeenCalledOnceWith(7);
      expect(page.querySelector('tbody')!.textContent).toContain('Nobody has a diet plan yet');
    });

    it('says when loading fails', () => {
      service.getDiets.and.returnValue(throwError(() => new Error()));
      expect(open(DietsComponent).page.textContent).toContain('could not be loaded');
    });
  });

  describe('one plan', () => {
    const openPlan = (dietId: number) => {
      const opened = open(DietComponent, { dietId });
      return { ...opened, choose: (member: any) => opened.fixture.debugElement.query(By.directive(PlanMembersComponent)).componentInstance.choose(member) };
    };

    it('gives the plan to a member', () => {
      openPlan(1).choose(members[1]);
      expect(service.assign).toHaveBeenCalledOnceWith({ DietId: 1, UserId: 2, StartDate: toDay(new Date()) });
    });

    it('asks before it replaces another plan', () => {
      const { choose, fixture, page } = openPlan(2);
      choose(members[0]);
      fixture.detectChanges();
      expect(service.assign).not.toHaveBeenCalled();
      expect(page.querySelector('.refused')!.textContent).toContain('follows "Light" now');
      page.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
      expect(service.assign).toHaveBeenCalled();
    });

    it('asks before it deletes the plan', () => {
      const { component } = openPlan(1);
      answer = false;
      component.remove();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      component.remove();
      expect(service.remove).toHaveBeenCalledOnceWith(1);
      expect(navigate).toHaveBeenCalledWith(['/main/dietPlans']);
    });

    it('says when there is no such plan', () => {
      expect(open(DietComponent, { dietId: 99 }).page.textContent).toContain('There is no such plan');
    });
  });

  describe('form', () => {
    it('makes a new plan, with the meals in the order of the day', () => {
      const { component } = open(DietFormComponent);
      expect(component.meals.length).toBe(3);
      component.meals.removeAt(2);
      component.save();
      expect(service.add).not.toHaveBeenCalled();
      component.form.patchValue({ name: ' Mine ' });
      component.meals.at(0).patchValue({ name: 'Late', time: '22:00' });
      component.meals.controls.forEach(meal => meal.controls.items.at(0).patchValue({ food: ' Dal ', amount: '1 cup' }));
      component.save();
      const item = { Food: 'Dal', Amount: '1 cup', Calories: 0, Protein: 0 };
      expect(service.add).toHaveBeenCalledOnceWith({
        DietId: 0, Name: 'Mine', Goal: 'Lose weight', FoodType: 'Vegetarian', Note: '',
        Meals: [{ Name: 'Lunch', Time: '13:00', Items: [item] }, { Name: 'Late', Time: '22:00', Items: [item] }]
      });
      expect(navigate).toHaveBeenCalledWith(['/main/dietPlans', 9]);
    });

    it('fills in a food that is known, but does not replace what is typed', () => {
      const { component } = open(DietFormComponent);
      const items = component.meals.at(0).controls.items;
      items.at(0).patchValue({ food: 'oats' });
      component.complete(0, 0);
      expect(items.at(0).value).toEqual(oats);
      expect(component.totals()).toEqual({ calories: 230, protein: 8 });
      component.addItem(0);
      items.at(1).patchValue({ food: 'oats', amount: '10 g' });
      component.complete(0, 1);
      expect(items.at(1).value.amount).toBe('10 g');
    });

    it('changes a plan', () => {
      const { component } = open(DietFormComponent, { dietId: 2 });
      component.save();
      const sent = service.update.calls.mostRecent().args[0];
      expect(sent.DietId).toBe(2);
      expect(sent.Name).toBe('Mass');
      expect(sent.Meals[0].Items.map(i => i.Food)).toEqual(['Oats', 'Eggs']);
    });

    it('starts a copy as a new plan', () => {
      const { component } = open(DietFormComponent, {}, { copy: 1 });
      component.save();
      const sent = service.add.calls.mostRecent().args[0];
      expect(sent.DietId).toBe(0);
      expect(sent.Name).toBe('Light (copy)');
      expect(sent.Note).toBe('Drink water');
    });
  });
});

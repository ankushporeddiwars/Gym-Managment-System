import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { toDay } from '../../../services/members/member-status';
import { PackageService } from '../../../services/package/package.service';
import { WorkoutService } from '../../../services/workouts/workout.service';
import { PlanMembersComponent } from '../shared/plan-members/plan-members.component';
import { ExerciseLibraryComponent } from './exercise-library/exercise-library.component';
import { WorkoutFormComponent } from './workout-form/workout-form.component';
import { WorkoutComponent } from './workout/workout.component';
import { WorkoutsComponent } from './workouts.component';

const exercises = [
  { exerciseId: 1, name: 'Squat', muscle: 'Legs', equipment: 'Barbell', howTo: 'Sit back' },
  { exerciseId: 2, name: 'Plank', muscle: 'Core', equipment: '', howTo: '' },
  { exerciseId: 3, name: 'Row', muscle: 'Back', equipment: '', howTo: '' },
];
const item = (exerciseId: number) => ({ exerciseId, sets: 3, reps: '10', rest: 60, note: '' });
const workouts = [
  { workoutId: 1, name: 'Basics', goal: 'Stay fit', level: 'Beginner', days: [{ name: 'A', items: [item(1), item(2)] }, { name: 'B', items: [item(1)] }] },
  { workoutId: 2, name: 'Strong', goal: 'Get stronger', level: 'Advanced', days: [{ name: 'A', items: [item(1)] }] },
];
const assignments = [{ assignmentId: 7, workoutId: 1, userId: 1, memberName: 'M1 Rao', startDate: '2026-01-01' }];
const members = [1, 2].map(userId => ({ userId, firstName: `M${userId}`, lastName: 'Rao', contactNumber: 9000000000 + userId, startDate: '2020-01-01', endDate: '2999-12-31' })) as any[];

describe('Workout plans', () => {
  let service: jasmine.SpyObj<WorkoutService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let navigate: jasmine.Spy;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('WorkoutService', ['getExercises', 'addExercise', 'updateExercise', 'removeExercise', 'getWorkouts', 'add', 'update', 'remove', 'getAssignments', 'assign', 'unassign']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getExercises.and.returnValue(of(exercises));
    service.getWorkouts.and.returnValue(of(workouts));
    service.getAssignments.and.returnValue(of(assignments));
    [service.addExercise, service.updateExercise, service.removeExercise, service.update, service.remove, service.assign, service.unassign].forEach(s => s.and.returnValue(of(null)));
    service.add.and.returnValue(of({ workoutId: 9 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: WorkoutService, useValue: service },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: toastr },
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
    it('shows the plans, and takes a plan away from a member', () => {
      const { page, component, fixture } = open(WorkoutsComponent);
      expect(page.querySelector('.cards a')!.textContent).toContain('3 exercises, 1 member');
      component.part.set('Members');
      fixture.detectChanges();
      page.querySelector<HTMLButtonElement>('tbody .btn-danger')!.click();
      fixture.detectChanges();
      expect(service.unassign).toHaveBeenCalledOnceWith(7);
      expect(page.querySelector('tbody')!.textContent).toContain('Nobody has a workout plan yet');
    });

    it('says when loading fails', () => {
      service.getWorkouts.and.returnValue(throwError(() => new Error()));
      expect(open(WorkoutsComponent).page.textContent).toContain('could not be loaded');
    });
  });

  describe('library', () => {
    const library = () => {
      const { fixture, component } = open(WorkoutsComponent);
      component.part.set('Exercises');
      fixture.detectChanges();
      return { fixture, library: fixture.debugElement.query(By.directive(ExerciseLibraryComponent)).componentInstance as ExerciseLibraryComponent };
    };

    it('adds an exercise, but not one with a name it has', () => {
      const { library: l } = library();
      l.show(null);
      l.form.patchValue({ name: ' squat ' });
      l.save();
      expect(service.addExercise).not.toHaveBeenCalled();
      l.form.patchValue({ name: ' Lunge ', muscle: 'Legs' });
      l.save();
      expect(service.addExercise).toHaveBeenCalledOnceWith({ ExerciseId: 0, Name: 'Lunge', Muscle: 'Legs', Equipment: '', HowTo: '' });
    });

    it('can keep the name when editing', () => {
      const { library: l } = library();
      l.show(exercises[0]);
      l.save();
      expect(service.updateExercise.calls.mostRecent().args[0].Name).toBe('Squat');
    });

    it('does not delete an exercise that a plan needs', () => {
      const { library: l } = library();
      answer = true;
      l.remove(exercises[0]);
      expect(service.removeExercise).not.toHaveBeenCalled();
      expect(toastr.error.calls.mostRecent().args[0]).toContain('Basics, Strong');
      l.remove(exercises[2]);
      expect(service.removeExercise).toHaveBeenCalledOnceWith(3);
    });
  });

  describe('one plan', () => {
    const choose = (fixture: ComponentFixture<WorkoutComponent>, member: any) =>
      fixture.debugElement.query(By.directive(PlanMembersComponent)).componentInstance.choose(member);

    it('gives the plan to a member', () => {
      choose(open(WorkoutComponent, { workoutId: 1 }).fixture, members[1]);
      expect(service.assign).toHaveBeenCalledOnceWith({ WorkoutId: 1, UserId: 2, StartDate: toDay(new Date()) });
    });

    it('asks before it replaces another plan', () => {
      const { fixture, page } = open(WorkoutComponent, { workoutId: 2 });
      choose(fixture, members[0]);
      fixture.detectChanges();
      expect(service.assign).not.toHaveBeenCalled();
      expect(page.querySelector('.refused')!.textContent).toContain('follows "Basics" now');
      page.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
      expect(service.assign).toHaveBeenCalled();
    });

    it('asks before it deletes the plan', () => {
      const { component } = open(WorkoutComponent, { workoutId: 1 });
      answer = false;
      component.remove();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      component.remove();
      expect(service.remove).toHaveBeenCalledOnceWith(1);
      expect(navigate).toHaveBeenCalledWith(['/main/workoutPlans']);
    });

    it('says when there is no such plan', () => {
      expect(open(WorkoutComponent, { workoutId: 99 }).page.textContent).toContain('There is no such plan');
    });
  });

  describe('form', () => {
    it('makes a new plan', () => {
      const { component } = open(WorkoutFormComponent);
      component.save();
      expect(service.add).not.toHaveBeenCalled();
      component.form.patchValue({ name: ' Legs ' });
      component.days.at(0).controls.items.at(0).patchValue({ exerciseId: 1, sets: 4, reps: ' 8-12 ' });
      component.save();
      expect(service.add).toHaveBeenCalledOnceWith({
        WorkoutId: 0, Name: 'Legs', Goal: 'Build muscle', Level: 'Beginner',
        Days: [{ Name: 'Day 1', Items: [{ ExerciseId: 1, Sets: 4, Reps: '8-12', Rest: 60, Note: '' }] }]
      });
      expect(navigate).toHaveBeenCalledWith(['/main/workoutPlans', 9]);
    });

    it('changes the order of the exercises', () => {
      const { component, fixture, page } = open(WorkoutFormComponent, { workoutId: 1 });
      page.querySelector<HTMLButtonElement>('[aria-label="Move exercise 1 down"]')!.click();
      fixture.detectChanges();
      component.save();
      const sent = service.update.calls.mostRecent().args[0];
      expect(sent.WorkoutId).toBe(1);
      expect(sent.Days.map(d => d.Items.map(i => i.ExerciseId))).toEqual([[2, 1], [1]]);
    });

    it('needs an exercise on every day', () => {
      const { component, fixture, page } = open(WorkoutFormComponent, { workoutId: 2 });
      component.days.at(0).controls.items.removeAt(0);
      component.save();
      fixture.detectChanges();
      expect(service.update).not.toHaveBeenCalled();
      expect(page.textContent).toContain('Add at least one exercise');
    });

    it('starts a copy as a new plan', () => {
      const { component } = open(WorkoutFormComponent, {}, { copy: 1 });
      component.save();
      const sent = service.add.calls.mostRecent().args[0];
      expect(sent.WorkoutId).toBe(0);
      expect(sent.Name).toBe('Basics (copy)');
      expect(sent.Days.length).toBe(2);
    });
  });
});

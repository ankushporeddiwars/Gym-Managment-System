import { IExercise, IWorkout } from '../../app/dataModels/models/IWorkout';
import { IUsers } from '../../app/dataModels/models/IUser';
import { minutesOf, plansWith, workoutMessage, workoutText } from './workout-plan';

const exercises = [{ exerciseId: 1, name: 'Squat' }, { exerciseId: 2, name: 'Plank' }] as IExercise[];
const workout: IWorkout = {
  workoutId: 1, name: 'Legs & core', goal: '', level: '', days: [{
    name: 'Day 1', items: [
      { exerciseId: 1, sets: 4, reps: '8-12', rest: 90, note: 'Slowly' },
      { exerciseId: 2, sets: 3, reps: '30 s', rest: 0, note: '' },
    ]
  }]
};
const other: IWorkout = { ...workout, workoutId: 2, name: 'Other', days: [] };
const member = (extra: Partial<IUsers> = {}) =>
  ({ userId: 5, firstName: 'Asha', contactNumber: 9000000001, startDate: '2020-01-01', endDate: '2999-12-31', ...extra }) as IUsers;

describe('workout plan', () => {
  it('estimates the time of a day', () => {
    // 4 x 135 s + 3 x 30 s = 10 min 30 s
    expect(minutesOf(workout.days[0])).toBe(10);
    expect(minutesOf({ name: '', items: [] })).toBe(5);
    const cardio = { exerciseId: 1, sets: 1, reps: '20 min', rest: 0, note: '' };
    expect(minutesOf({ name: '', items: [cardio] })).toBe(20);
    expect(minutesOf({ name: '', items: [{ ...cardio, sets: 10, reps: '8-12' }] })).toBe(10);
  });

  it('knows which plans contain an exercise', () => {
    expect(plansWith(1, [workout, other])).toEqual(['Legs & core']);
    expect(plansWith(3, [workout, other])).toEqual([]);
  });

  it('writes the plan as text', () => {
    expect(workoutText(workout, exercises)).toBe('*Day 1*\n- Squat: 4 x 8-12, rest 90 s (Slowly)\n- Plank: 3 x 30 s');
    expect(workoutMessage(member(), workout, exercises)).toContain(encodeURIComponent('"Legs & core"'));
  });
});

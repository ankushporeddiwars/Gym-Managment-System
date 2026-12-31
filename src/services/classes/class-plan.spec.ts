import { IClassBooking, IGymClass } from '../../app/dataModels/models/IGymClass';
import { IUsers } from '../../app/dataModels/models/IUser';
import { bookingProblem, changeEffects, classesOf, endOf, endsTomorrow, findClash, placesOf, weekDayOf } from './class-plan';

const yoga: IGymClass = { classId: 1, name: 'Yoga', trainer: 'Priya', room: 'Studio', days: [1, 3], start: '18:00', minutes: 60, capacity: 2 };
const other = (change: Partial<IGymClass>): IGymClass => ({ ...yoga, classId: 2, name: 'Other', ...change });
// 1 June 2026 is a Monday
const booking = (bookingId: number, userId: number, date = '2026-06-01', classId = 1) => ({ bookingId, classId, date, userId, memberName: '' }) as IClassBooking;

describe('class plan', () => {
  it('knows days and times', () => {
    expect(weekDayOf(new Date(2026, 5, 1))).toBe(1);
    expect(weekDayOf(new Date(2026, 5, 7))).toBe(7);
    expect(endOf({ start: '18:30', minutes: 45 })).toBe('19:15');
    expect(endsTomorrow({ start: '23:00', minutes: 60 })).toBeFalse();
    expect(endsTomorrow({ start: '23:30', minutes: 60 })).toBeTrue();
  });

  it('sorts the classes of a day by time', () => {
    expect(classesOf([yoga, other({ start: '07:00' }), other({ days: [2] })], 1).map(c => c.start)).toEqual(['07:00', '18:00']);
  });

  it('finds a room or trainer that is needed twice', () => {
    expect(findClash([yoga], other({ start: '18:30', trainer: 'Sam', room: ' studio ' }))).toBe('Studio is taken by Yoga on Monday, 18:00 to 19:00.');
    expect(findClash([yoga], other({ start: '17:30', room: 'Hall' }))).toContain('Priya already teaches');
    expect(findClash([yoga], other({ start: '19:00' }))).toBe('');
    expect(findClash([yoga], other({ days: [2] }))).toBe('');
    expect(findClash([yoga], other({ room: '', trainer: '' }))).toBe('');
    expect(findClash([yoga], yoga)).toBe('');
  });

  it('gives the places in the order of booking', () => {
    const list = [booking(9, 1), booking(3, 2), booking(5, 3), booking(4, 4, '2026-06-03')];
    const places = placesOf(list, yoga, '2026-06-01');
    expect(places.booked.map(b => b.userId)).toEqual([2, 3]);
    expect(places.waiting.map(b => b.userId)).toEqual([1]);
    // Somebody cancels: the one waiting moves up
    expect(placesOf(list.slice(0, 1).concat(list[2]), yoga, '2026-06-01').waiting).toEqual([]);
  });

  it('tells what a change does to the bookings', () => {
    const list = [booking(1, 1), booking(2, 2), booking(3, 1, '2026-06-03')];
    expect(changeEffects(yoga, { ...yoga, name: 'New' }, list)).toEqual([]);
    expect(changeEffects(yoga, { ...yoga, days: [1] }, list)[0]).toContain('removed, because the class is no longer held on that day: 1.');
    expect(changeEffects(yoga, { ...yoga, capacity: 1 }, list)).toEqual(['Bookings that will move to the waiting list: 1.']);
    expect(changeEffects(yoga, { ...yoga, start: '19:00' }, list)[0]).toContain('new time');
  });
});

describe('bookingProblem', () => {
  const member = (extra: Partial<IUsers> = {}) => ({ userId: 1, firstName: 'Asha', startDate: '2026-01-01', endDate: '2026-12-31', ...extra }) as IUsers;
  const spin = other({ start: '18:30' });
  const problem = (m: IUsers, bookings: IClassBooking[] = []) => bookingProblem(m, yoga, '2026-06-01', [yoga, spin], bookings);

  it('has none for an active member', () => {
    expect(problem(member())).toBeNull();
    expect(problem(member(), [booking(1, 1, '2026-06-03')])).toBeNull();
  });

  it('refuses a second place and two classes at the same time', () => {
    expect(problem(member(), [booking(1, 1)])).toEqual(jasmine.objectContaining({ canIgnore: false }));
    expect(problem(member(), [booking(1, 1, '2026-06-01', 2)])!.text).toContain('has booked Other');
  });

  it('looks at the membership on the day of the class', () => {
    expect(problem(member({ endDate: '2026-05-31' }))!.text).toContain('ends before this class, on 31/05/2026');
    expect(problem(member({ endDate: '2026-06-01' }))).toBeNull();
    expect(problem(member({ freezeFrom: '2026-05-20', freezeTo: '2026-06-01' }))!.canIgnore).toBeTrue();
  });
});

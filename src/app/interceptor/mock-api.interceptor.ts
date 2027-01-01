// Answers API calls with sample data, to try the pages without a server.
// Turn it on with `useMockApi: true` in src/config/api-endpoint-settings.ts.
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { isDevMode } from '@angular/core';
import { delay, of } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IPayment, paymentMethods } from '../dataModels/models/IPayment';
import { toDay } from '../../services/members/member-status';
import { addDays, fromDay } from '../../services/members/membership-dates';
import { IEnquiry } from '../dataModels/models/IEnquiry';
import { IClassBooking, IGymClass } from '../dataModels/models/IGymClass';
import { weekDayOf } from '../../services/classes/class-plan';
import { IPtPlan, SessionStatus } from '../dataModels/models/IPtPlan';
import { IExercise, IWorkout, IWorkoutAssignment } from '../dataModels/models/IWorkout';
import { IDiet, IDietAssignment } from '../dataModels/models/IDiet';
import { IMeasurement } from '../dataModels/models/IMeasurement';
import { IExpense } from '../dataModels/models/IExpense';
import { IProduct, IStockChange } from '../dataModels/models/IProduct';
import { ISale } from '../dataModels/models/ISale';
import { ISalary } from '../dataModels/models/ISalary';
import { salaryCount } from '../../services/staff/payroll';
import { IStaffLeave, IStaffMark } from '../dataModels/models/IStaffAttendance';
import { IStaff, IStaffDocument } from '../dataModels/models/IStaff';
import { IVisit } from '../dataModels/models/IVisit';
import { toTime } from '../../services/attendance/attendance-figures';
import { IPackage } from '../dataModels/models/IPackage';
import { IClient } from '../dataModels/models/IClient';
import { IGymProfile, IPublicGym } from '../dataModels/models/IGym';
import { cleanCode, placeOf } from '../../services/gym/gym-page';
import { gymHeader } from './gym-code.interceptor';
import { IAccessTemplate, IAppUser, IMyAccess } from '../dataModels/models/IAppUser';
import { allPages } from '../../services/access/access-rules';
import { EventMessageKind, ICampaign, IMessage, IMessageSettings } from '../dataModels/models/IMessage';
import { campaignTexts, dueMessages, eventMessage, startSettings, updateMessages } from '../../services/messages/message-rules';

/** A day relative to today, so the sample data never gets old. */
const daysFromToday = (days: number): string => toDay(addDays(new Date(), days));

/** More members for the dashboard: id, name, gender, city, package, day it started and how many days it runs. */
const moreUsers = ([
  [4, 'Kiran', 'M', 'Pune', 1, -27, 30, { dateOfBirth: '1998' + daysFromToday(0).slice(4) }],
  [5, 'Neha', 'F', 'Pune', 1, -17, 30, { dateOfBirth: '1999' + daysFromToday(3).slice(4) }],
  [6, 'Arjun', 'M', 'Mumbai', 2, -64, 90],
  [7, 'Divya', 'F', 'Nagpur', 2, -40, 90, { remainingAmount: 1000, remaingAmtPayDate: daysFromToday(3) }],
  [8, 'Imran', 'M', 'Pune', 3, -200, 365],
  [9, 'Sara', 'F', 'Mumbai', 3, -90, 372, { freezeFrom: daysFromToday(-2), freezeTo: daysFromToday(4), freezeReason: 'Travel' }],
  [10, 'Vikram', 'M', 'Nashik', 1, 3, 30],
  [11, 'Pooja', 'F', 'Pune', 1, -45, 30, { messagesOk: false }],
  [12, 'Rahul', 'M', 'Nagpur', 2, -220, 90],
  [13, 'Fatima', 'F', 'Mumbai', 3, -640, 365],
  [14, 'Joseph', 'M', 'Pune', 2, -80, 71, { cancelledOn: daysFromToday(-10), cancelReason: 'Moving away' }],
] as [number, string, string, string, number, number, number, object?][])
  .map(([userId, firstName, gender, city, packageId, start, days, extra]) => ({
    userId, firstName, lastName: 'Sample', contactNumber: 9000000000 + userId, height: 170, weight: 70, gender,
    address: `${userId} Test Street`, city, email: `${firstName.toLowerCase()}@example.com`, dateOfBirth: '1996-06-15',
    startDate: daysFromToday(start), endDate: daysFromToday(start + days - 1), packageId, remainingAmount: 0, ...extra
  }));

const defaultUsers = [
  {
    userId: 1, firstName: 'Asha', lastName: 'Sample', contactNumber: 9000000001, height: 165, weight: 60,
    gender: 'F', address: '1 Test Street', city: 'Pune', email: 'asha@example.com',
    dateOfBirth: '1995-04-12', startDate: '2026-01-01', endDate: '2026-12-31',
    packageId: 3, remainingAmount: 0
  },
  {
    userId: 2, firstName: 'Ravi', lastName: 'Sample', contactNumber: 9000000002, height: 178, weight: 82,
    gender: 'M', address: '2 Test Street', city: 'Mumbai', email: 'ravi@example.com',
    dateOfBirth: '1990-09-30', startDate: '2026-09-01', endDate: '2026-11-30',
    packageId: 2, remainingAmount: 1500, remaingAmtPayDate: '2026-12-10'
  },
  {
    userId: 3, firstName: 'Meera', lastName: 'Sample', contactNumber: 9000000003, height: 160, weight: 55,
    gender: 'F', address: '3 Test Street', city: 'Nagpur', email: 'meera@example.com',
    dateOfBirth: '2000-01-20', startDate: '2026-10-01', endDate: '2027-09-30',
    packageId: 3, remainingAmount: 5000, remaingAmtPayDate: '2027-01-15'
  },
  ...moreUsers,
].map(user => ({ messagesOk: true, ...user }));

const defaultPackages: IPackage[] = [
  { id: 1, package: 'Gym', duration: 1, months: '1 Month', fee: 1000, isActive: 1 },
  { id: 2, package: 'Gym + Cardio', duration: 3, months: '3 Months', fee: 4000, isActive: 1 },
  { id: 3, package: 'Personal Training', duration: 12, months: '12 Months', fee: 15000, isActive: 1 },
];

const firstPayments: IPayment[] = [
  {
    id: 1, receiptNo: 'R-0001', date: '2026-01-01', userId: 1, memberName: 'Asha Sample', purpose: 'Registration',
    packageName: 'Personal Training (12 Months)', amount: 15000, method: 'UPI', balance: 0
  },
  {
    id: 2, receiptNo: 'R-0002', date: '2026-09-01', userId: 2, memberName: 'Ravi Sample', purpose: 'Registration',
    packageName: 'Gym + Cardio (3 Months)', amount: 2500, method: 'Cash', balance: 1500
  },
  {
    id: 3, receiptNo: 'R-0003', date: '2026-10-01', userId: 3, memberName: 'Meera Sample', purpose: 'Registration',
    packageName: 'Personal Training (12 Months)', amount: 10000, method: 'Card', balance: 5000
  },
];
/** The registration of each member above, and two older payments for the yearly chart. */
const defaultPayments: IPayment[] = [
  ...firstPayments,
  ...moreUsers.map(user => ({ user, days: 0 })),
  ...moreUsers.filter(user => [8, 13].includes(user.userId)).map(user => ({ user, days: -365 })),
].map(entry => {
  if (!('user' in entry)) {
    return entry;
  }
  const { user, days } = entry;
  const bought = defaultPackages.find(p => p.id === user.packageId)!;
  const paidOn = toDay(addDays(fromDay(user.startDate), days));
  return {
    id: 0, receiptNo: '', userId: user.userId, memberName: `${user.firstName} ${user.lastName}`,
    // Paid on the first day, or today when the membership starts later.
    date: paidOn < daysFromToday(0) ? paidOn : daysFromToday(0),
    purpose: 'Registration' as const, packageName: `${bought.package} (${bought.months})`,
    amount: bought.fee - user.remainingAmount, method: paymentMethods[user.userId % paymentMethods.length],
    balance: user.remainingAmount
  };
}).sort((a, b) => a.date.localeCompare(b.date))
  .map((payment, i) => ({ ...payment, id: i + 1, receiptNo: 'R-' + String(i + 1).padStart(4, '0') }));

const enquiry = (enquiryId: number, firstName: string, gender: string, asked: number, goal: string, source: string, more: Partial<IEnquiry>): IEnquiry => ({
  enquiryId, firstName, lastName: 'Sample', contactNumber: 9100000000 + enquiryId, email: '', gender, goal, source,
  packageId: null, note: '', date: daysFromToday(asked), status: 'Open', nextType: null, nextDate: null, followUps: [], ...more
});
const defaultEnquiries: IEnquiry[] = [
  enquiry(1, 'Rohan', 'M', -6, 'Build muscle', 'Instagram', {
    packageId: 2, note: 'Wants to train in the evening', nextType: 'Call', nextDate: daysFromToday(-1),
    followUps: [{ date: daysFromToday(-4), type: 'Call', outcome: 'Needs time', note: 'Is comparing prices' }]
  }),
  enquiry(2, 'Anita', 'F', -1, 'Lose weight', 'Walk-in', { note: 'Saw the gym while passing by', nextType: 'Call', nextDate: daysFromToday(0) }),
  enquiry(3, 'Farhan', 'M', -3, 'Stay fit', 'Friend', {
    packageId: 1, nextType: 'Trial', nextDate: daysFromToday(0),
    followUps: [{ date: daysFromToday(-2), type: 'WhatsApp', outcome: 'Interested', note: 'Would like to try a workout first' }]
  }),
  enquiry(4, 'Lakshmi', 'F', -2, 'Group classes', 'Google', { note: 'Asked about yoga', nextType: 'WhatsApp', nextDate: daysFromToday(2) }),
  enquiry(5, 'David', 'M', -12, 'Personal training', 'Phone call', {
    packageId: 3, nextType: 'Visit', nextDate: daysFromToday(12),
    followUps: [{ date: daysFromToday(-10), type: 'Call', outcome: 'Interested', note: 'Is travelling, comes when back' }]
  }),
  enquiry(6, 'Sunita', 'F', -20, 'Lose weight', 'Facebook', {
    status: 'Lost', lostReason: 'Too far away',
    followUps: [{ date: daysFromToday(-18), type: 'Call', outcome: 'Not interested', note: 'Found a gym near the office' }]
  }),
];

/** Visits of the last 90 days and a few of today. Members 7 and 8 have stopped coming. */
const defaultVisits: IVisit[] = defaultUsers.flatMap((user: any) => {
  const visit = (start: Date, minutes: number | null) => ({
    userId: user.userId, memberName: `${user.firstName} ${user.lastName}`, checkIn: toTime(start),
    checkOut: minutes === null ? null : toTime(new Date(start.getTime() + minutes * 60_000))
  });
  const mayCome = (day: string) => day >= user.startDate && day <= user.endDate && !(user.freezeFrom && day >= user.freezeFrom);
  const lastDay = ({ 7: 9, 8: 20 } as Record<number, number>)[user.userId] ?? 1;
  const list = [];
  for (let ago = 90; ago >= lastDay; ago--) {
    const date = addDays(new Date(), -ago);
    const rests = (date.getDay() === 0 && user.userId % 2 === 1) || (user.userId * 7 + ago * 3 + (ago >> 2)) % 10 >= 6;
    if (mayCome(toDay(date)) && !rests) {
      date.setHours([18, 7, 18, 19, 8, 18, 6, 17, 18, 20][user.userId % 10], (user.userId * 13 + ago * 7) % 60);
      list.push(visit(date, 45 + (user.userId * 11 + ago * 5) % 50));
    }
  }
  const [minutesAgo, stay] = ({ 3: [150, 80], 4: [70, null], 5: [40, null], 6: [15, null] } as Record<number, (number | null)[]>)[user.userId] ?? [];
  const start = new Date(Date.now() - (minutesAgo ?? 0) * 60_000);
  if (minutesAgo && toDay(start) === daysFromToday(0) && mayCome(daysFromToday(0))) {
    list.push(visit(start, stay));
  }
  return list;
}).sort((a, b) => a.checkIn.localeCompare(b.checkIn)).map((visit, i) => ({ ...visit, visitId: i + 1 }));

const gymClass = (classId: number, name: string, trainer: string, room: string, days: number[], start: string, minutes: number, capacity: number): IGymClass =>
  ({ classId, name, trainer, room, days, start, minutes, capacity });
const defaultClasses: IGymClass[] = [
  gymClass(1, 'Morning Yoga', 'Coach Priya', 'Studio', [1, 3, 5], '07:00', 60, 12),
  gymClass(2, 'HIIT', 'Coach Sam', 'Main Floor', [2, 4], '07:00', 30, 10),
  gymClass(3, 'Spinning', 'Coach Sam', 'Cycle Room', [1, 3, 5], '18:00', 45, 4),
  gymClass(4, 'Zumba', 'Coach Rhea', 'Studio', [2, 4, 6], '18:30', 45, 4),
  gymClass(5, 'Strength Basics', 'Coach Sam', 'Main Floor', [6], '09:00', 60, 8),
  gymClass(6, 'Evening Yoga', 'Coach Priya', 'Studio', [7], '17:00', 60, 12),
];
/** Bookings of the next seven days. Spinning and Zumba are full, with somebody waiting. */
const defaultClassBookings: IClassBooking[] = Array.from({ length: 7 }, (_, i) => daysFromToday(i)).flatMap(date =>
  defaultClasses.filter(c => c.days.includes(weekDayOf(fromDay(date)))).flatMap(c =>
    defaultUsers.filter(u => [3, 4, 5, 6, 7, 8].includes(u.userId) && date >= u.startDate && date <= u.endDate)
      .slice(0, c.capacity === 4 ? 5 : 2 + c.classId % 3)
      .map(u => ({ classId: c.classId, date, userId: u.userId, memberName: `${u.firstName} ${u.lastName}` }))
  )).map((booking, i) => ({ ...booking, bookingId: i + 1 }));

let sampleSessionId = 1;
/** Sessions: days from today, time, status. */
const ptPlan = (planId: number, userId: number, trainer: string, goal: string, sessionCount: number, from: number, to: number, sessions: [number, string, SessionStatus][]): IPtPlan => {
  const user = defaultUsers.find(u => u.userId === userId)!;
  return {
    planId, userId, memberName: `${user.firstName} ${user.lastName}`, trainer, goal, sessionCount, startDate: daysFromToday(from), endDate: daysFromToday(to),
    sessions: sessions.map(([day, start, status]) => ({ sessionId: sampleSessionId++, date: daysFromToday(day), start, minutes: 60, status }))
  };
};
const defaultPtPlans: IPtPlan[] = [
  ptPlan(1, 8, 'Coach Sam', 'Build muscle', 12, -21, 60, [[-18, '16:00', 'Done'], [-14, '16:00', 'Done'], [-11, '16:00', 'Missed'], [-7, '16:00', 'Done'], [0, '16:00', 'Planned'], [4, '16:00', 'Planned']]),
  ptPlan(2, 3, 'Coach Priya', 'Better posture', 8, -40, 20, [[-35, '10:00', 'Done'], [-30, '10:00', 'Done'], [-24, '10:00', 'Done'], [-17, '10:00', 'Done'], [-10, '10:00', 'Done'], [-3, '10:00', 'Done'], [3, '10:00', 'Planned']]),
  ptPlan(3, 6, 'Coach Rhea', 'Run 5 km', 8, -10, 50, [[-6, '11:00', 'Done'], [-1, '11:00', 'Planned']]),
  ptPlan(4, 9, 'Coach Sam', 'Lose weight', 4, -60, 5, [[-55, '15:00', 'Done'], [-48, '15:00', 'Done'], [-41, '15:00', 'Done'], [-34, '15:00', 'Done']]),
];

const defaultExercises: IExercise[] = ([
  ['Bench Press', 'Chest', 'Barbell', 'Lower the bar to the chest, elbows close to the body, then press up.'],
  ['Push-up', 'Chest', '', 'Body in one line, chest down to the floor.'],
  ['Lat Pulldown', 'Back', 'Cable', 'Pull the bar to the upper chest without leaning back.'],
  ['Seated Row', 'Back', 'Cable', 'Pull to the belly and squeeze the shoulder blades together.'],
  ['Shoulder Press', 'Shoulders', 'Dumbbells', 'Press up from the shoulders, keep the back straight.'],
  ['Lateral Raise', 'Shoulders', 'Dumbbells', 'Lift the arms sideways up to shoulder height.'],
  ['Biceps Curl', 'Arms', 'Dumbbells', 'Keep the elbows still at the sides.'],
  ['Triceps Pushdown', 'Arms', 'Cable', 'Push down until the arms are straight.'],
  ['Squat', 'Legs', 'Barbell', 'Sit back until the thighs are level, knees over the toes.'],
  ['Leg Press', 'Legs', 'Machine', 'Lower slowly, do not lock the knees at the top.'],
  ['Lunge', 'Legs', 'Dumbbells', 'Long step forward, back knee close to the floor.'],
  ['Plank', 'Core', '', 'Hold the body in one line on the forearms.'],
  ['Crunch', 'Core', '', 'Lift only the shoulders, look at the ceiling.'],
  ['Treadmill', 'Cardio', 'Treadmill', 'A pace at which you can still talk.'],
  ['Rowing', 'Cardio', 'Rowing machine', 'Push with the legs first, then pull.'],
  ['Deadlift', 'Full body', 'Barbell', 'Bar close to the legs, back straight from start to end.'],
]).map(([name, muscle, equipment, howTo], i) => ({ exerciseId: i + 1, name, muscle, equipment, howTo }));
/** Exercises: ID, sets, reps, rest. */
const workoutDay = (name: string, items: [number, number, string, number][]) =>
  ({ name, items: items.map(([exerciseId, sets, reps, rest]) => ({ exerciseId, sets, reps, rest, note: '' })) });
const defaultWorkouts: IWorkout[] = [
  {
    workoutId: 1, name: 'Full Body Start', goal: 'Stay fit', level: 'Beginner', days: [
      workoutDay('Day A', [[14, 1, '10 min', 0], [10, 3, '12', 60], [3, 3, '12', 60], [2, 3, '8', 60], [12, 3, '30 s', 45]]),
      workoutDay('Day B', [[15, 1, '10 min', 0], [11, 3, '10', 60], [4, 3, '12', 60], [5, 3, '10', 60], [13, 3, '15', 45]]),
    ]
  },
  {
    workoutId: 2, name: 'Push, Pull, Legs', goal: 'Build muscle', level: 'Intermediate', days: [
      workoutDay('Push', [[1, 4, '8-12', 90], [5, 3, '8-12', 90], [6, 3, '12-15', 60], [8, 3, '12-15', 60]]),
      workoutDay('Pull', [[16, 3, '6-8', 120], [3, 4, '8-12', 90], [4, 3, '10-12', 90], [7, 3, '12', 60]]),
      workoutDay('Legs', [[9, 4, '8-10', 120], [10, 3, '12', 90], [11, 3, '10', 60], [12, 3, '45 s', 45]]),
    ]
  },
  {
    workoutId: 3, name: 'Fat Burn Circuit', goal: 'Lose weight', level: 'Beginner', days: [
      workoutDay('Circuit', [[14, 1, '15 min', 0], [2, 4, '10', 30], [11, 4, '12', 30], [13, 4, '20', 30], [15, 1, '10 min', 0]]),
    ]
  },
];
const defaultWorkoutAssignments: IWorkoutAssignment[] = [
  { assignmentId: 1, workoutId: 2, userId: 8, memberName: 'Imran Sample', startDate: daysFromToday(-21) },
  { assignmentId: 2, workoutId: 1, userId: 5, memberName: 'Neha Sample', startDate: daysFromToday(-14) },
  { assignmentId: 3, workoutId: 3, userId: 6, memberName: 'Arjun Sample', startDate: daysFromToday(-10) },
];

/** Foods: name, amount, kcal, protein. */
const dietMeal = (name: string, time: string, items: [string, string, number, number][]) =>
  ({ name, time, items: items.map(([food, amount, calories, protein]) => ({ food, amount, calories, protein })) });
const defaultDiets: IDiet[] = [
  {
    dietId: 1, name: 'Light Vegetarian', goal: 'Lose weight', foodType: 'Vegetarian', note: 'Drink 2 to 3 litres of water a day. No sugar in tea or coffee.', meals: [
      dietMeal('Breakfast', '08:00', [['Oats with milk', '1 bowl', 280, 12], ['Apple', '1', 95, 0]]),
      dietMeal('Lunch', '13:00', [['Roti', '2', 200, 6], ['Dal', '1 cup', 200, 12], ['Mixed vegetables', '1 cup', 120, 4], ['Curd', '1 small bowl', 90, 5]]),
      dietMeal('Snack', '17:00', [['Roasted chana', '30 g', 110, 6]]),
      dietMeal('Dinner', '20:00', [['Paneer bhurji', '100 g', 260, 18], ['Salad', '1 bowl', 50, 2], ['Roti', '1', 100, 3]]),
    ]
  },
  {
    dietId: 2, name: 'Muscle Gain', goal: 'Build muscle', foodType: 'Non-vegetarian', note: 'Eat within an hour after training.', meals: [
      dietMeal('Breakfast', '07:30', [['Boiled eggs', '4', 310, 25], ['Whole wheat toast', '2 slices', 160, 8], ['Banana', '1', 105, 1]]),
      dietMeal('Lunch', '13:00', [['Rice', '1.5 cups', 310, 6], ['Chicken curry', '150 g', 330, 38], ['Dal', '1 cup', 200, 12]]),
      dietMeal('Before training', '17:00', [['Peanut butter sandwich', '1', 290, 11], ['Milk', '1 glass', 150, 8]]),
      dietMeal('Dinner', '20:30', [['Grilled fish', '150 g', 230, 36], ['Roti', '3', 300, 9], ['Mixed vegetables', '1 cup', 120, 4]]),
    ]
  },
  {
    dietId: 3, name: 'Balanced with Eggs', goal: 'Stay fit', foodType: 'With eggs', note: '', meals: [
      dietMeal('Breakfast', '08:30', [['Vegetable omelette', '2 eggs', 210, 14], ['Whole wheat toast', '1 slice', 80, 4]]),
      dietMeal('Lunch', '13:30', [['Rice', '1 cup', 205, 4], ['Rajma', '1 cup', 220, 14], ['Salad', '1 bowl', 50, 2]]),
      dietMeal('Dinner', '20:00', [['Roti', '2', 200, 6], ['Mixed vegetables', '1 cup', 120, 4], ['Curd', '1 small bowl', 90, 5]]),
    ]
  },
];
const defaultDietAssignments: IDietAssignment[] = [
  { assignmentId: 1, dietId: 2, userId: 8, memberName: 'Imran Sample', startDate: daysFromToday(-20) },
  { assignmentId: 2, dietId: 1, userId: 7, memberName: 'Divya Sample', startDate: daysFromToday(-8) },
];

/** Every 30 days since the member started: the first and the last numbers, and an even way between them. */
const sampleProgress = (userId: number, daysAgo: number, times: number, first: number[], last: number[]) => Array.from({ length: times }, (_, i) => {
  const [weight, bodyFat, chest, waist, hips, arm, thigh] = first.map((from, k) => {
    const wobble = i && i < times - 1 ? ((i * 5 + k * 3) % 4 - 1.5) * 0.3 : 0;
    return Math.round((from + (last[k] - from) * i / Math.max(1, times - 1) + wobble) * 10) / 10;
  });
  return { userId, date: daysFromToday(-(daysAgo + (times - 1 - i) * 30)), weight, bodyFat, chest, waist, hips, arm, thigh, note: i ? '' : 'First measurement' };
}).filter(m => m.date >= defaultUsers.find(u => u.userId === userId)!.startDate);
const defaultMeasurements: IMeasurement[] = [
  ...sampleProgress(1, 6, 12, [66.5, 31, 92, 82, 101, 29, 58], [60.2, 26.5, 89, 74.5, 96, 27.5, 55]),
  ...sampleProgress(3, 12, 3, [57, 28, 88, 72, 95, 26, 54], [55.4, 27, 87.5, 70.5, 94, 26.3, 53.5]),
  ...sampleProgress(8, 40, 5, [68, 16, 96, 80, 93, 32, 53], [72.5, 15.2, 100, 81, 95, 34.5, 56]),
].map((m, i) => ({ ...m, measurementId: i + 1 }));

/** What the gym paid in this month and the 14 before it, without the salaries. */
const defaultExpenses: IExpense[] = Array.from({ length: 15 }, (_, i) => 14 - i).flatMap(ago => {
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth() - ago, 1);
  const row = (day: number, category: string, amount: number, paidTo: string, method: IExpense['method'], note = '') =>
    ({ expenseId: 0, date: toDay(new Date(month.getFullYear(), month.getMonth(), day)), category, amount, paidTo, method, billNo: '', note });
  const summer = [3, 4, 5].includes(month.getMonth()) ? 4200 : 0;
  return [
    row(1, 'Rent', 45000, 'Building Owner', 'Bank Transfer'),
    row(5, 'Internet and phone', 1499, 'Sample Telecom', 'UPI'),
    row(10, 'Electricity and water', 9200 + summer + ago * 137 % 1900, 'City Power', 'UPI'),
    row(26, 'Cleaning', 4500, 'Clean Team', 'Cash'),
    ...(ago % 3 === 0 ? [row(15, 'Marketing', 3500 + ago * 100, 'Print Shop', 'Card', 'Leaflets and banner')] : []),
    ...(ago % 4 === 1 ? [row(18, 'Repairs', 2800 + ago * 150, 'Fix It Service', 'Cash', 'Treadmill belt')] : []),
    ...(ago === 6 ? [row(20, 'Equipment', 38500, 'Sample Fitness Store', 'Card', 'Dumbbell set and rack')] : []),
  ];
}).filter(e => e.date <= daysFromToday(0)).map((e, i) => ({ ...e, expenseId: i + 1, billNo: `B-${String(i + 1).padStart(3, '0')}` }));

const staffMember = (staffId: number, name: string, role: string, joined: number, salary: number, shifts: [number[], string, string][], left: number | null = null): IStaff => ({
  staffId, name, role, contactNumber: 9000000100 + staffId, email: `${name.toLowerCase().replace(/ /g, '.')}@example.com`, address: `${staffId} Sample Street, Pune`,
  emergencyContact: '', joinedOn: daysFromToday(joined), leftOn: left === null ? null : daysFromToday(left), salary, sessionPay: role === 'Trainer' ? 300 : null, note: '',
  shifts: shifts.map(([days, start, end]) => ({ days, start, end }))
});
const defaultStaff: IStaff[] = [
  staffMember(1, 'Coach Sam', 'Trainer', -700, 28000, [[[1, 2, 3, 4, 5, 6], '06:30', '11:00'], [[1, 2, 3, 4, 5], '15:30', '20:00']]),
  staffMember(2, 'Coach Priya', 'Trainer', -520, 24000, [[[1, 3, 5], '06:30', '12:00'], [[7], '16:00', '19:00']]),
  staffMember(3, 'Coach Rhea', 'Trainer', -260, 22000, [[[2, 4, 6], '10:30', '20:00']]),
  staffMember(4, 'Nisha Sample', 'Front desk', -400, 18000, [[[1, 2, 3, 4, 5, 6], '06:00', '14:00']]),
  staffMember(5, 'Farhan Sample', 'Front desk', -150, 18000, [[[1, 2, 3, 4, 5, 6], '14:00', '22:00']]),
  staffMember(6, 'Lata Sample', 'Cleaner', -610, 12000, [[[1, 2, 3, 4, 5, 6, 7], '13:00', '16:00']]),
  staffMember(7, 'Mohan Sample', 'Security', -330, 15000, [[[1, 2, 3, 4, 5, 6], '22:00', '06:00']]),
  staffMember(8, 'Vikas Sample', 'Front desk', -800, 17000, [[[1, 2, 3, 4, 5, 6], '14:00', '22:00']], -151),
];

const defaultStaffLeaves: IStaffLeave[] = [
  { leaveId: 1, staffId: 2, kind: 'Sick leave', from: daysFromToday(-13), to: daysFromToday(-10), reason: 'Fever', status: 'Approved' },
  { leaveId: 2, staffId: 5, kind: 'Casual leave', from: daysFromToday(6), to: daysFromToday(8), reason: 'Family wedding', status: 'Requested' },
  { leaveId: 3, staffId: 6, kind: 'Unpaid leave', from: daysFromToday(-30), to: daysFromToday(-29), reason: '', status: 'Refused' },
];
/** The last 75 days by the shifts, some late or absent. Yesterday one is missing, and today only one came so far. */
const defaultStaffMarks: IStaffMark[] = defaultStaff.flatMap(staff => Array.from({ length: 76 }, (_, i) => 75 - i).flatMap((ago): IStaffMark[] => {
  const date = addDays(new Date(), -ago);
  const day = toDay(date);
  const shifts = staff.shifts.filter(s => s.days.includes(date.getDay() || 7));
  const away = defaultStaffLeaves.some(l => l.staffId === staff.staffId && l.status === 'Approved' && l.from <= day && l.to >= day);
  if (!shifts.length || away || day < staff.joinedOn || (staff.leftOn && day > staff.leftOn) || (ago === 1 && staff.staffId === 6) || (ago === 0 && staff.staffId !== 4)) {
    return [];
  }
  const luck = (staff.staffId * 17 + ago * 7) % 41;
  const plus = (time: string, minutes: number) => {
    const total = (Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes + 1440) % 1440;
    return [Math.floor(total / 60), total % 60].map(n => String(n).padStart(2, '0')).join(':');
  };
  const checkIn = plus(shifts[0].start, luck === 5 || luck === 20 ? 25 : luck % 9 - 4);
  return [luck === 11 ? { staffId: staff.staffId, date: day, status: 'Absent', checkIn: null, checkOut: null }
    : luck === 30 ? { staffId: staff.staffId, date: day, status: 'Half day', checkIn, checkOut: plus(checkIn, 180) }
    : { staffId: staff.staffId, date: day, status: 'Present', checkIn, checkOut: ago ? plus(shifts[shifts.length - 1].end, luck % 7) : null }];
}));

/** The salaries of the 14 months before this one, each paid on the 3rd of the next month. Worked out when they are first needed. */
let defaultSalaries: ISalary[] | undefined;
const sampleSalaries = (): ISalary[] => defaultSalaries ??= Array.from({ length: 14 }, (_, i) => 14 - i).flatMap(ago => {
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth() - ago, 1);
  const paidOn = toDay(new Date(month.getFullYear(), month.getMonth() + 1, 3));
  return paidOn > toDay(now) ? [] : defaultStaff.flatMap((staff): Omit<ISalary, 'salaryId'>[] => {
    const { monthly, workDays, cutDays, cut, sessions, sessionAmount, due } = salaryCount(staff, month, defaultStaffMarks, defaultStaffLeaves, defaultPtPlans);
    return due <= 0 ? [] : [{
      staffId: staff.staffId, staffName: staff.name, role: staff.role, month: toDay(month).slice(0, 7), monthly, workDays, cutDays, cut, sessions, sessionAmount,
      bonus: 0, deduction: 0, amount: due, paidOn, method: 'Bank Transfer', note: ''
    }];
  });
}).map((salary, i) => ({ ...salary, salaryId: i + 1 }));
const salaryExpense = (salary: ISalary, expenseId: number): IExpense => ({
  expenseId, date: salary.paidOn, category: 'Salaries', amount: salary.amount, paidTo: salary.staffName, method: salary.method, billNo: '',
  note: `Salary of ${fromDay(salary.month + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`, salaryId: salary.salaryId
});

const sampleProduct = (productId: number, name: string, category: string, price: number, cost: number | null, stock: number, lowStock: number, expires: number | null = null, active = true): IProduct =>
  ({ productId, name, category, code: `P-${100 + productId}`, price, cost, stock, lowStock, expiresOn: expires === null ? null : daysFromToday(expires), active });
const defaultProducts: IProduct[] = [
  sampleProduct(1, 'Whey Protein 1 kg', 'Protein and supplements', 2499, 1950, 14, 5, 210),
  sampleProduct(2, 'Creatine 250 g', 'Protein and supplements', 899, 640, 4, 5, 300),
  sampleProduct(3, 'Pre-Workout 300 g', 'Protein and supplements', 1299, 930, 6, 3, 18),
  sampleProduct(4, 'Protein Bar', 'Snacks', 90, 62, 48, 20, 75),
  sampleProduct(5, 'Water Bottle 1 l', 'Drinks', 20, 11, 9, 24),
  sampleProduct(6, 'Energy Drink 250 ml', 'Drinks', 60, 42, 36, 12, 120),
  sampleProduct(7, 'Shaker 700 ml', 'Accessories', 299, 170, 0, 4),
  sampleProduct(8, 'Gym Gloves', 'Accessories', 449, 260, 11, 4),
  sampleProduct(9, 'Gym T-Shirt', 'Clothing', 599, null, 22, 6),
  sampleProduct(10, 'Skipping Rope, old model', 'Accessories', 199, 90, 0, 0, null, false),
];
/** Two or three sales on each of the last 41 days. */
const defaultSales: ISale[] = Array.from({ length: 41 }, (_, i) => 40 - i).flatMap(ago =>
  ['08:20', '18:45', '20:10'].slice(0, ago % 3 ? 2 : 3).map((time, i): Omit<ISale, 'saleId' | 'receiptNo'> => {
    const luck = ago * 5 + i * 7;
    const items = [[4, 5, 6, 5, 4, 1, 5, 8, 4, 6, 3][luck % 11], ...(luck % 4 === 0 ? [[7, 2, 9][luck % 3]] : [])].map(id => {
      const { productId, name, price, cost } = defaultProducts[id - 1];
      return { productId, name, price, cost, quantity: price < 100 ? 1 + luck % 3 : 1 };
    });
    const user = luck % 3 ? defaultUsers[luck % defaultUsers.length] : null;
    return {
      soldAt: `${daysFromToday(-ago)}T${time}:00`, userId: user?.userId ?? null, memberName: user ? `${user.firstName} ${user.lastName}` : '', items, discount: 0,
      amount: items.reduce((sum, item) => sum + item.price * item.quantity, 0), method: paymentMethods[luck % 3], cancelled: false
    };
  })).filter(s => s.soldAt <= toTime(new Date())).map((s, i) => ({ ...s, saleId: i + 1, receiptNo: `S-${String(i + 1).padStart(4, '0')}` }));

/** Every product: a first stock, a delivery, the sales, and some pieces that broke. It ends at the stock of today. */
const defaultStockChanges: IStockChange[] = defaultProducts.flatMap((p, i) => {
  const row = (date: string, kind: string, quantity: number, note = '') => ({ productId: p.productId, date, kind, quantity, note });
  const later = [
    ...(p.stock ? [row(daysFromToday(-25), 'Received', Math.ceil(p.stock / 2))] : []),
    ...(p.stock && i % 3 === 0 ? [row(daysFromToday(-9), 'Damaged or lost', -1, 'Broken packet')] : []),
    ...defaultSales.flatMap(s => s.items.filter(item => item.productId === p.productId).map(item => row(s.soldAt.slice(0, 10), 'Sold', -item.quantity, s.receiptNo))),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let stockAfter = 0;
  return [row(daysFromToday(-70), 'Opening stock', p.stock - later.reduce((sum, c) => sum + c.quantity, 0)), ...later]
    .map(c => ({ ...c, stockAfter: stockAfter += c.quantity }));
}).map((c, i) => ({ ...c, changeId: i + 1 }));

/** Festivals that move have the date of 2027. Local calendars can differ by a day. */
const defaultCampaigns: ICampaign[] = ([
  ['Offer', '20% off when you come back this month', daysFromToday(0), false, true, ['Inactive members']],
  ['Event', 'the yoga morning', daysFromToday(5), false, true, ['Active members']],
  ['Festival', 'New Year', '2027-01-01', true, true, ['Active members', 'Inactive members']],
  ['Festival', 'Republic Day', '2027-01-26', true, false, ['Active members']],
  ['Festival', 'Holi', '2027-03-23', false, false, ['Active members']],
  ['Festival', 'Independence Day', '2027-08-15', true, false, ['Active members']],
  ['Festival', 'Raksha Bandhan', '2027-08-17', false, false, ['Active members']],
  ['Festival', 'Ganesh Chaturthi', '2027-09-04', false, false, ['Active members']],
  ['Festival', 'Dussehra', '2027-10-09', false, false, ['Active members']],
  ['Festival', 'Diwali', '2027-10-29', false, true, ['Active members', 'Inactive members']],
  ['Festival', 'Christmas', '2027-12-25', true, false, ['Active members']],
] as [ICampaign['kind'], string, string, boolean, boolean, ICampaign['audiences']][])
  .map(([kind, title, sendOn, yearly, isOn, audiences], i) => ({ campaignId: i + 1, kind, title, text: campaignTexts[kind], channel: 'WhatsApp', audiences, sendOn, yearly, isOn }));

/** What would have gone out in the last two weeks. */
const defaultMessages = (): IMessage[] => Array.from({ length: 14 }, (_, i) => daysFromToday(i - 14))
  .flatMap(day => dueMessages(defaultUsers as any, defaultPackages, startSettings(), [], day))
  .map((message, i) => ({ ...message, messageId: i + 1, status: 'Sent', doneAt: `${message.day}T10:00:00` }));

const defaultTemplates: IAccessTemplate[] = ([
  ['Front desk', ['registration', 'allUsers', 'searchMembers', 'renewal', 'membershipChanges', 'enquiry', 'followUps', 'checkIn', 'attendanceHistory',
    'classSchedule', 'classBookings', 'payments', 'pendingFees', 'printReceipt', 'sales', 'messages']],
  ['Trainer', ['checkIn', 'classSchedule', 'classBookings', 'ptSessions', 'workoutPlans', 'dietPlans', 'bodyProgress']],
  ['Accountant', ['payments', 'pendingFees', 'printReceipt', 'expenses', 'payroll', 'products', 'sales']],
  ['Manager', allPages],
] as [string, string[]][]).map(([name, pages], i) => ({ templateId: i + 1, name, pages }));
const defaultAppUsers: IAppUser[] = ([
  ['admin', 'Gym Owner', null, 0], ['nisha', 'Nisha Sample', 4, 1], ['sam', 'Coach Sam', 1, 2], ['vikas', 'Vikas Sample', 8, 1],
] as [string, string, number | null, number][]).map(([userName, name, staffId, template], i) => ({
  appUserId: i + 1, userName, name, staffId, isAdmin: !template, isActive: true, templateId: template || null, pages: defaultTemplates[template - 1]?.pages ?? []
}));

const defaultGyms: IGymProfile[] = [
  {
    code: 'explore-gym', name: 'Explore Gym', headline: 'Load the bar.', logo: '', cover: '/assets/gym-cover.jpg',
    about: 'A gym for beginners and for people who have trained for years. Coaches show you every exercise in your first week and write a plan with you.\n\nCome by for a free trial visit.',
    photos: [{ url: '/assets/gym-cover.jpg', caption: 'Strength area' }, { url: '/assets/gym-login-still.webp', caption: 'Our plates' }],
    features: ['Cardio machines', 'Free weights', 'Personal training', 'Group classes', 'Yoga', 'Lockers', 'Showers', 'Parking'],
    address: '12 Sample Street', city: 'Mumbai', phone: '9000000100', email: 'hello@explore-gym.example', instagram: '', facebook: '',
    hours: [{ days: 'Monday to Saturday', time: '6 AM to 10 PM' }, { days: 'Sunday', time: '7 AM to 1 PM' }], theme: 'blue', showPrices: true, isPublished: true
  },
  {
    code: 'iron-temple', name: 'Iron Temple', headline: 'Old school strength.', logo: '', cover: '',
    about: 'A small gym with heavy weights and no waiting.', photos: [], features: ['Free weights', 'Strength machines', 'Drinking water', 'Women only hours'],
    address: '4 Example Road', city: 'Pune', phone: '9000000200', email: '', instagram: '', facebook: '',
    hours: [{ days: 'Every day', time: '5 AM to 11 PM' }], theme: 'orange', showPrices: true, isPublished: true
  },
];

// Every gym has its own data. The first one keeps the plain names below, the others have their code in it: "mock-iron-temple:users".
const firstGym = defaultGyms[0].code;
const defaultClients: IClient[] = defaultGyms.map((gym, i) => ({
  code: gym.code, name: gym.name, city: gym.city, contactName: ['Gym Owner', 'Temple Owner'][i], phone: gym.phone, email: gym.email, adminUserName: 'admin',
  paidUntil: [daysFromToday(60), daysFromToday(-5)][i], note: '', isActive: true, createdOn: daysFromToday([-400, -20][i]), memberCount: 0
}));
/** The gym of the call that is being answered. */
let gymCode = firstGym;
const keyOf = (key: string) => gymCode === firstGym || ['mock-gyms', 'mock-clients'].includes(key) ? key : key.replace('mock-', `mock-${gymCode}:`);
const save = (key: string, value: string) => localStorage.setItem(keyOf(key), value);
/** What a new gym starts with. Everything else is empty. */
const starters = ['mock-gyms', 'mock-clients', 'mock-packages', 'mock-exercises', 'mock-message-settings', 'mock-app-users', 'mock-access-templates'];

// Members, payments, packages, enquiries, visits, classes, class bookings, training plans, exercises, workouts, diets, measurements, expenses, salaries, products, sales, messages and staff are kept in the browser, so changes survive a reload.
// To start again from the defaults, delete "mock-users", "mock-payments", "mock-packages", "mock-enquiries",
// "mock-visits", "mock-classes", "mock-class-bookings", "mock-pt-plans",
// "mock-exercises", "mock-workouts", "mock-workout-assignments", "mock-diets", "mock-diet-assignments",
// "mock-measurements", "mock-expenses", "mock-salaries", "mock-products", "mock-stock-changes", "mock-sales", "mock-messages",
// "mock-message-settings", "mock-campaigns", "mock-gyms", "mock-clients", "mock-app-users", "mock-access-templates", "mock-hidden-pages", "mock-staff", "mock-staff-documents",
// "mock-staff-marks" and "mock-staff-leaves" from localStorage.
const read = <T>(key: string, defaults: T[]): T[] => {
  const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(keyOf(key));
  return saved ? JSON.parse(saved) : gymCode === firstGym || starters.includes(key) ? defaults : [];
};
const readGyms = () => read('mock-gyms', defaultGyms);
const findGym = (code: string) => readGyms().find(g => g.code === cleanCode(code));
const readClients = () => read('mock-clients', defaultClients);
const writeClients = (list: IClient[]) => save('mock-clients', JSON.stringify(list));
const isSwitchedOff = (code: string) => readClients().find(c => c.code === code)?.isActive === false;
const readPackages = () => read('mock-packages', defaultPackages);
const writePackages = (list: IPackage[]) => save('mock-packages', JSON.stringify(list));
// whatsAppOk, audience and a missing channel come from a day before text messages were added.
const readUsers = () => read<any>('mock-users', defaultUsers).map(({ whatsAppOk, ...u }) => ({ ...u, messagesOk: u.messagesOk ?? whatsAppOk }));
const readPayments = () => read('mock-payments', defaultPayments);
const readEnquiries = () => read('mock-enquiries', defaultEnquiries);
const writeEnquiries = (list: IEnquiry[]) => save('mock-enquiries', JSON.stringify(list));
const readVisits = () => read('mock-visits', defaultVisits);
const writeVisits = (list: IVisit[]) => save('mock-visits', JSON.stringify(list));
const readClasses = () => read('mock-classes', defaultClasses);
const writeClasses = (list: IGymClass[]) => save('mock-classes', JSON.stringify(list));
const readClassBookings = () => read('mock-class-bookings', defaultClassBookings);
const writeClassBookings = (list: IClassBooking[]) => save('mock-class-bookings', JSON.stringify(list));
const readPtPlans = () => read('mock-pt-plans', defaultPtPlans);
const writePtPlans = (list: IPtPlan[]) => save('mock-pt-plans', JSON.stringify(list));
const updatePtPlans = (change: (plan: IPtPlan) => object) => {
  writePtPlans(readPtPlans().map(plan => ({ ...plan, ...change(plan) })));
  return null;
};
const readExercises = () => read('mock-exercises', defaultExercises);
const writeExercises = (list: IExercise[]) => save('mock-exercises', JSON.stringify(list));
const readWorkouts = () => read('mock-workouts', defaultWorkouts);
const writeWorkouts = (list: IWorkout[]) => save('mock-workouts', JSON.stringify(list));
const readWorkoutAssignments = () => read('mock-workout-assignments', defaultWorkoutAssignments);
const writeWorkoutAssignments = (list: IWorkoutAssignment[]) => save('mock-workout-assignments', JSON.stringify(list));
const readDiets = () => read('mock-diets', defaultDiets);
const writeDiets = (list: IDiet[]) => save('mock-diets', JSON.stringify(list));
const readDietAssignments = () => read('mock-diet-assignments', defaultDietAssignments);
const writeDietAssignments = (list: IDietAssignment[]) => save('mock-diet-assignments', JSON.stringify(list));
const readMeasurements = () => read('mock-measurements', defaultMeasurements);
const writeMeasurements = (list: IMeasurement[]) => save('mock-measurements', JSON.stringify(list));
const readExpenses = () => read('mock-expenses', [...defaultExpenses, ...sampleSalaries().map(s => salaryExpense(s, 1000 + s.salaryId))]);
const writeExpenses = (list: IExpense[]) => save('mock-expenses', JSON.stringify(list));
const readSalaries = () => read('mock-salaries', sampleSalaries());
const writeSalaries = (list: ISalary[]) => save('mock-salaries', JSON.stringify(list));
const readProducts = () => read('mock-products', defaultProducts);
const writeProducts = (list: IProduct[]) => save('mock-products', JSON.stringify(list));
const readStockChanges = () => read('mock-stock-changes', defaultStockChanges);
const writeStockChanges = (list: IStockChange[]) => save('mock-stock-changes', JSON.stringify(list));
const readSales = () => read('mock-sales', defaultSales);
const writeSales = (list: ISale[]) => save('mock-sales', JSON.stringify(list));
/** Changes the stock of a product and writes it in the history. */
const addStockChange = (productId: number, quantity: number, kind: string, date: string, note: string, change: Partial<IProduct> = {}) => {
  const product = readProducts().find(p => p.productId === productId);
  if (!product) {
    return;
  }
  const stockAfter = product.stock + quantity;
  const history = readStockChanges();
  writeStockChanges([...history, { changeId: Math.max(0, ...history.map(c => c.changeId)) + 1, productId, date, kind, quantity, stockAfter, note }]);
  writeProducts(readProducts().map(p => p.productId === productId ? { ...p, ...change, stock: stockAfter } : p));
};
const readCampaigns = (): ICampaign[] => read<any>('mock-campaigns', defaultCampaigns).map(({ audience, ...c }) => ({
  channel: 'WhatsApp', ...c,
  audiences: c.audiences ?? (audience === 'Former members' ? ['Inactive members'] : audience === 'All members' ? ['Active members', 'Inactive members'] : ['Active members'])
}));
const writeCampaigns = (list: ICampaign[]) => save('mock-campaigns', JSON.stringify(list));
/** Kept as a list of one. */
const readMessageSettings = (): IMessageSettings => ({ ...startSettings(), ...read('mock-message-settings', [startSettings()])[0] });
const writeMessages = (list: IMessage[]) => save('mock-messages', JSON.stringify(list));
/** With everything that is due by now. */
const readMessages = (): IMessage[] => updateMessages(read('mock-messages', defaultMessages()).map(m => ({ ...m, channel: m.channel ?? 'WhatsApp' })), readMessageSettings(), toTime(new Date()),
  day => dueMessages(readUsers(), readPackages(), readMessageSettings(), readCampaigns(), day));
/** The message with the receipt, after a registration, renewal or payment. */
const addEventMessage = (kind: EventMessageKind, userId: number, payment: IPayment | null) => {
  const message = eventMessage(kind, readUsers().find(u => u.userId === userId), payment, readPackages(), readMessageSettings(), daysFromToday(0));
  if (message) {
    const list = readMessages();
    writeMessages([...list, { ...message, messageId: Math.max(0, ...list.map(m => m.messageId)) + 1, status: 'To send', doneAt: null }]);
  }
};
const readAppUsers = () => read('mock-app-users', gymCode === firstGym ? defaultAppUsers : defaultAppUsers.filter(u => u.isAdmin));
const writeAppUsers = (list: IAppUser[]) => save('mock-app-users', JSON.stringify(list));
const readTemplates = () => read('mock-access-templates', defaultTemplates);
const writeTemplates = (list: IAccessTemplate[]) => save('mock-access-templates', JSON.stringify(list));
const findAppUser = (userName: string) => readAppUsers().find(u => u.userName.toLowerCase() === userName.trim().toLowerCase());
/** The password is never kept here, so the sample login does not check it. */
const withoutPassword = (body: object): any => {
  const { password, ...user } = camelCase(body);
  return user;
};
const readStaff = () => read('mock-staff', defaultStaff);
const writeStaff = (list: IStaff[]) => save('mock-staff', JSON.stringify(list));
/** With the files. The browser has room for a few only, then adding one fails. */
const readStaffDocuments = () => read('mock-staff-documents', [] as (IStaffDocument & { content: string })[]);
const writeStaffDocuments = (list: (IStaffDocument & { content: string })[]) => save('mock-staff-documents', JSON.stringify(list));
const readStaffMarks = () => read('mock-staff-marks', defaultStaffMarks);
const writeStaffMarks = (list: IStaffMark[]) => save('mock-staff-marks', JSON.stringify(list));
const readStaffLeaves = () => read('mock-staff-leaves', defaultStaffLeaves);
const writeStaffLeaves = (list: IStaffLeave[]) => save('mock-staff-leaves', JSON.stringify(list));
const updateEnquiry = (id: number, change: (enquiry: IEnquiry) => object) =>
  writeEnquiries(readEnquiries().map(e => e.enquiryId === id ? { ...e, ...change(e) } : e));
const updateUser = (userId: number, change: (user: any) => object) =>
  save('mock-users', JSON.stringify(readUsers().map(u => u.userId === userId ? { ...u, ...change(u) } : u)));
const dayBefore = (day: string) => new Date(Date.parse(day.slice(0, 10)) - 86_400_000).toISOString();
/** Adds a payment to the history. `user` is the member after the payment. */
const addPayment = (user: any, payment: Pick<IPayment, 'amount' | 'method' | 'purpose' | 'note'> & { date?: string }) => {
  if (payment.amount <= 0) {
    return null;
  }
  const list = readPayments();
  const id = Math.max(0, ...list.map(p => p.id)) + 1;
  const bought = readPackages().find(p => p.id === user.packageId);
  const now = new Date();
  const added: IPayment = {
    date: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString(),
    ...payment,
    id,
    receiptNo: 'R-' + String(id).padStart(4, '0'),
    userId: user.userId,
    memberName: `${user.firstName} ${user.lastName}`,
    packageName: bought ? `${bought.package} (${bought.months})` : '',
    balance: user.remainingAmount,
  };
  save('mock-payments', JSON.stringify([...list, added]));
  return added;
};
/** The API is sent "FirstName" and answers with "firstName". */
const camelCase = (body: object) =>
  Object.fromEntries(Object.entries(body).map(([k, v]) => [k[0].toLowerCase() + k.slice(1), v]));

/** The same for everything inside, such as the days of a workout. */
const camelCaseAll = (value: any): any => Array.isArray(value) ? value.map(camelCaseAll)
  : value && typeof value === 'object' ? camelCase(Object.fromEntries(Object.entries(value).map(([k, v]) => [k, camelCaseAll(v)]))) : value;

/**
 * Add a line here when a new page needs another endpoint. Key: "METHOD path", matched by its start.
 * `id` is the number at the end of the address, if there is one. `call` is the whole "METHOD path?query".
 */
const mocks: Record<string, (body: any, id: number, call: string) => unknown> = {
  'POST api/Authenticate/login': body => {
    const { Username: userName, GymCode } = JSON.parse(body);
    const gym = findGym(GymCode);
    if (!gym) {
      return null;
    }
    gymCode = gym.code;
    if (isSwitchedOff(gymCode)) {
      return { isSwitchedOff: true };
    }
    return findAppUser(userName)?.isActive === false ? null
      : { user: { userName }, token: 'mock-token', refresh_Token: 'mock-refresh-token' };
  },
  // The sample name is "seller", with any password.
  'POST api/Seller/Login': body => body.Username.toLowerCase() === 'seller' ? { token: 'mock-seller-token' } : null,
  'GET api/Seller/Client': () => readClients().map(client => {
    gymCode = client.code;
    return { ...client, memberCount: readUsers().length };
  }),
  'POST api/Seller/Client': body => {
    const { adminPassword, ...client } = camelCase(body) as any;
    writeClients([...readClients(), { ...client, createdOn: daysFromToday(0), memberCount: 0 }]);
    save('mock-gyms', JSON.stringify([...readGyms(), {
      code: client.code, name: client.name, headline: '', about: '', logo: '', cover: '', photos: [], features: [], address: '', city: client.city, phone: client.phone,
      email: client.email, instagram: '', facebook: '', hours: [], theme: 'blue', showPrices: true, isPublished: false
    } satisfies IGymProfile]));
    gymCode = client.code;
    writeAppUsers([{ ...defaultAppUsers[0], userName: client.adminUserName, name: client.contactName || 'Admin' }]);
    return null;
  },
  'PUT api/Seller/Client/': (body, _, call) => {
    const { adminPassword, ...client } = camelCase(body) as any;
    writeClients(readClients().map(c => c.code === call.split('/')[3] ? { ...c, ...client } : c));
    return null;
  },
  'POST api/Public/Gym/': (body, _, call) => {
    gymCode = cleanCode(decodeURIComponent(call.split('/')[3]));
    const list = readEnquiries();
    writeEnquiries([...list, {
      ...camelCase(body), enquiryId: Math.max(0, ...list.map(e => e.enquiryId)) + 1, gender: '', source: 'Website',
      date: daysFromToday(0), status: 'Open', nextType: 'Call', nextDate: daysFromToday(0), followUps: []
    } as any]);
    return null;
  },
  'GET api/Public/Gym/': (_body, _id, call): IPublicGym | null => {
    const gym = findGym(decodeURIComponent(call.split('/')[3]));
    if (!gym) {
      return null;
    }
    gymCode = gym.code;
    // A hidden page gives away only what the login shows.
    return gym.isPublished && !isSwitchedOff(gymCode) ? { ...gym, packages: gym.showPrices ? readPackages().filter(p => p.isActive).map(({ id, package: name, months, fee }) => ({ id, package: name, months, fee })) : [] }
      : { ...gym, isPublished: false, headline: '', about: '', cover: '', photos: [], features: [], address: '', city: '', phone: '', email: '', instagram: '', facebook: '', hours: [], packages: [] };
  },
  'GET api/Public/Gym': (_body, _id, call) => {
    const words = (new URLSearchParams(call.split('?')[1]).get('search') ?? '').toLowerCase().split(/\s+/);
    return readGyms().filter(g => g.isPublished && !isSwitchedOff(g.code) && words.every(word => `${g.name} ${placeOf(g)}`.toLowerCase().includes(word)));
  },
  'GET api/GymProfile': () => findGym(gymCode) ?? null,
  'PUT api/GymProfile': body => {
    // The code is never taken from the page.
    save('mock-gyms', JSON.stringify(readGyms().map(g => g.code === gymCode ? { ...camelCaseAll(body), code: g.code } : g)));
    return null;
  },
  'GET api/AppUser/Me': (): IMyAccess => {
    const userName = decodeURIComponent(document.cookie.match(/(?:^|; )user=([^;]*)/)?.[1] ?? '');
    const user = findAppUser(userName);
    if ((user && !user.isActive) || isSwitchedOff(gymCode)) {
      return { userName, name: user?.name ?? userName, isAdmin: false, pages: [], hiddenPages: [] };
    }
    // Any other name is the admin, so that nobody is locked out of the sample data.
    return { userName, name: user?.name ?? userName, isAdmin: user?.isAdmin ?? true, pages: user?.pages ?? [], hiddenPages: read<string>('mock-hidden-pages', []) };
  },
  'GET api/AppUser': () => readAppUsers(),
  'POST api/AppUser': body => {
    const list = readAppUsers();
    writeAppUsers([...list, { ...withoutPassword(body), appUserId: Math.max(0, ...list.map(u => u.appUserId)) + 1 }]);
    return null;
  },
  'PUT api/AppUser/': (body, id) => {
    writeAppUsers(readAppUsers().map(u => u.appUserId === id ? withoutPassword(body) : u));
    return null;
  },
  'DELETE api/AppUser/': (_, id) => {
    writeAppUsers(readAppUsers().filter(u => u.appUserId !== id));
    return null;
  },
  'GET api/AccessTemplate': () => readTemplates(),
  'POST api/AccessTemplate': body => {
    const list = readTemplates();
    const added = { templateId: Math.max(0, ...list.map(t => t.templateId)) + 1, name: body.Name, pages: body.Pages };
    writeTemplates([...list, added]);
    return added;
  },
  'PUT api/AccessTemplate/': (body, id) => {
    const changed = { templateId: id, name: body.Name, pages: body.Pages };
    writeTemplates(readTemplates().map(t => t.templateId === id ? changed : t));
    if (body.UpdateUsers) {
      writeAppUsers(readAppUsers().map(u => u.templateId === id && !u.isAdmin ? { ...u, pages: body.Pages } : u));
    }
    return changed;
  },
  'DELETE api/AccessTemplate/': (_, id) => {
    writeTemplates(readTemplates().filter(t => t.templateId !== id));
    writeAppUsers(readAppUsers().map(u => u.templateId === id ? { ...u, templateId: null } : u));
    return null;
  },
  'PUT api/MenuSettings': body => {
    save('mock-hidden-pages', JSON.stringify(body.HiddenPages));
    return null;
  },
  'GET api/ShowAllUsers': () => readUsers(),
  'GET api/UserRegistration/GetUserDropDowns': () =>
    readPackages().filter(p => p.isActive).map(p => ({ ...p, packageType: p.id })),
  'POST api/UserRegistration': body => {
    const list = readUsers();
    const added: any = { ...camelCase(body), userId: Math.max(0, ...list.map(u => u.userId)) + 1 };
    save('mock-users', JSON.stringify([...list, added]));
    const payment = addPayment(added, { amount: body.Fees - body.RemainingAmount, method: body.PaymentMethod, purpose: 'Registration' });
    addEventMessage('Welcome', added.userId, payment);
    return added;
  },
  'GET api/UserRenewal': () => readUsers()[0],
  'POST api/UserRenewal': body => {
    const renewal = JSON.parse(JSON.stringify(body)); // dates become text, as on a real server
    const dayAfter = (day: string) => new Date(Date.parse(day.slice(0, 10)) + 86_400_000).toISOString().slice(0, 10);
    save('mock-users', JSON.stringify(readUsers().map(u => u.userId !== renewal.UserId ? u : {
      ...u,
      packageId: renewal.PackageId,
      // Renewed without a gap: the membership simply runs longer, so it stays active until then.
      startDate: !u.cancelledOn && renewal.StartDate.slice(0, 10) === dayAfter(u.endDate) ? u.startDate : renewal.StartDate,
      endDate: renewal.EndDate,
      cancelledOn: null,
      cancelReason: null,
      remainingAmount: renewal.RemainingAmount,
      remaingAmtPayDate: renewal.RemaingAmtPayDate,
    })));
    const payment = addPayment(readUsers().find(u => u.userId === renewal.UserId),
      { amount: renewal.PaidAmount, method: renewal.PaymentMethod, purpose: 'Renewal' });
    addEventMessage('Renewed', renewal.UserId, payment);
    return renewal;
  },
  'PUT api/Member/': (body, id) => {
    updateUser(id, () => camelCase(body));
    return readUsers().find(u => u.userId === id) ?? null;
  },
  'POST api/Membership/Freeze': body => {
    const change = JSON.parse(JSON.stringify(body));
    updateUser(change.UserId, () => ({
      freezeFrom: change.From, freezeTo: change.To, freezeReason: change.Reason, endDate: change.EndDate
    }));
    return change;
  },
  'POST api/Membership/Resume': body => {
    const change = JSON.parse(JSON.stringify(body));
    updateUser(change.UserId, u => change.On.slice(0, 10) <= u.freezeFrom.slice(0, 10)
      ? { freezeFrom: null, freezeTo: null, freezeReason: null, endDate: change.EndDate }
      : { freezeTo: dayBefore(change.On), endDate: change.EndDate });
    return change;
  },
  'POST api/Membership/Cancel': body => {
    const change = JSON.parse(JSON.stringify(body));
    updateUser(change.UserId, () => ({
      cancelledOn: change.On, cancelReason: change.Reason, endDate: change.On,
      freezeFrom: null, freezeTo: null, freezeReason: null // or it would come back after a renewal
    }));
    return change;
  },
  'GET api/Payment/': (_, id) => readPayments().find(p => p.id === id) ?? null,
  'GET api/Payment': () => readPayments(),
  'POST api/Payment': body => {
    const paid = JSON.parse(JSON.stringify(body));
    save('mock-users', JSON.stringify(readUsers().map(u => u.userId !== paid.UserId ? u : {
      ...u, remainingAmount: u.remainingAmount - paid.Amount, remaingAmtPayDate: paid.RemaingAmtPayDate
    })));
    const payment = addPayment(readUsers().find(u => u.userId === paid.UserId),
      { amount: paid.Amount, method: paid.Method, purpose: 'Pending Fees', note: paid.Note, date: paid.Date });
    addEventMessage('Payment', paid.UserId, payment);
    return payment;
  },
  'GET api/Enquiry': () => readEnquiries(),
  'POST api/Enquiry/FollowUp': body => {
    const contact = JSON.parse(JSON.stringify(body));
    updateEnquiry(contact.EnquiryId, e => ({
      status: contact.Outcome === 'Not interested' ? 'Lost' : 'Open',
      lostReason: contact.LostReason, nextType: contact.NextType, nextDate: contact.NextDate,
      followUps: [...e.followUps, { date: contact.Date, type: contact.Type, outcome: contact.Outcome, note: contact.Note }]
    }));
    return contact;
  },
  'POST api/Enquiry/Joined/': (_, id) => {
    updateEnquiry(id, () => ({ status: 'Joined', lostReason: null, nextType: null, nextDate: null }));
    return null;
  },
  'POST api/Enquiry': body => {
    const list = readEnquiries();
    const added: any = {
      ...camelCase(JSON.parse(JSON.stringify(body))), enquiryId: Math.max(0, ...list.map(e => e.enquiryId)) + 1,
      date: daysFromToday(0), status: 'Open', followUps: []
    };
    writeEnquiries([...list, added]);
    return added;
  },
  'PUT api/Enquiry/': (body, id) => {
    updateEnquiry(id, () => camelCase(body));
    return body;
  },
  'GET api/StaffDocument/': (_, id) => ({ content: readStaffDocuments().find(d => d.documentId === id)!.content }),
  'GET api/StaffDocument': (_body, _id, call) => {
    const staffId = Number(new URLSearchParams(call.split('?')[1]).get('staffId'));
    return readStaffDocuments().filter(d => d.staffId === staffId).map(({ content, ...rest }) => rest);
  },
  'POST api/StaffDocument': body => {
    const list = readStaffDocuments();
    const added: any = { ...camelCase(body), documentId: Math.max(0, ...list.map(d => d.documentId)) + 1 };
    writeStaffDocuments([...list, added]);
    return { documentId: added.documentId };
  },
  'DELETE api/StaffDocument/': (_, id) => {
    writeStaffDocuments(readStaffDocuments().filter(d => d.documentId !== id));
    return null;
  },
  'GET api/StaffAttendance': (_body, _id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    return readStaffMarks().filter(m => m.date >= query.get('from')! && m.date <= query.get('to')!);
  },
  'PUT api/StaffAttendance': body => {
    const mark = camelCase(body) as any;
    writeStaffMarks([...readStaffMarks().filter(m => m.staffId !== mark.staffId || m.date !== mark.date), mark]);
    return mark;
  },
  'DELETE api/StaffAttendance': (_body, _id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    writeStaffMarks(readStaffMarks().filter(m => m.staffId !== Number(query.get('staffId')) || m.date !== query.get('date')));
    return null;
  },
  'GET api/StaffLeave': () => readStaffLeaves(),
  'POST api/StaffLeave': body => {
    const list = readStaffLeaves();
    const added: any = { ...camelCase(body), leaveId: Math.max(0, ...list.map(l => l.leaveId)) + 1 };
    writeStaffLeaves([...list, added]);
    return added;
  },
  'PUT api/StaffLeave/': (body, id) => {
    writeStaffLeaves(readStaffLeaves().map(l => l.leaveId === id ? camelCase(body) as any : l));
    return body;
  },
  'DELETE api/StaffLeave/': (_, id) => {
    writeStaffLeaves(readStaffLeaves().filter(l => l.leaveId !== id));
    return null;
  },
  'GET api/Staff': () => readStaff(),
  'POST api/Staff': body => {
    const list = readStaff();
    const added = { ...camelCaseAll(body), staffId: Math.max(0, ...list.map(s => s.staffId)) + 1 };
    writeStaff([...list, added]);
    return added;
  },
  'PUT api/Staff/': (body, id) => {
    writeStaff(readStaff().map(s => s.staffId === id ? camelCaseAll(body) : s));
    return body;
  },
  'DELETE api/Staff/': (_, id) => {
    writeStaff(readStaff().filter(s => s.staffId !== id));
    writeStaffDocuments(readStaffDocuments().filter(d => d.staffId !== id));
    return null;
  },
  'GET api/Sale/': (_, id) => readSales().find(s => s.saleId === id) ?? null,
  'GET api/Sale': (_body, _id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    return readSales().filter(s => s.soldAt.slice(0, 10) >= query.get('from')! && s.soldAt.slice(0, 10) <= query.get('to')!);
  },
  'POST api/Sale': body => {
    const list = readSales();
    const saleId = Math.max(0, ...list.map(s => s.saleId)) + 1;
    const added: ISale = { ...camelCaseAll(body), saleId, receiptNo: `S-${String(saleId).padStart(4, '0')}`, cancelled: false };
    added.items = added.items.map(item => ({ ...item, cost: readProducts().find(p => p.productId === item.productId)?.cost ?? null }));
    writeSales([...list, added]);
    added.items.forEach(item => addStockChange(item.productId, -item.quantity, 'Sold', added.soldAt.slice(0, 10), added.receiptNo));
    return added;
  },
  'PUT api/Sale/Cancel/': (_, id) => {
    const sale = readSales().find(s => s.saleId === id)!;
    if (!sale.cancelled) {
      writeSales(readSales().map(s => s.saleId === id ? { ...s, cancelled: true } : s));
      sale.items.forEach(item => addStockChange(item.productId, item.quantity, 'Sale cancelled', daysFromToday(0), sale.receiptNo));
    }
    return null;
  },
  'GET api/ProductStock': (_body, _id, call) => {
    const productId = Number(new URLSearchParams(call.split('?')[1]).get('productId'));
    return readStockChanges().filter(c => c.productId === productId);
  },
  'POST api/ProductStock': body => {
    const product = readProducts().find(p => p.productId === body.ProductId)!;
    const quantity = body.Kind === 'Counted' ? body.Quantity - product.stock : body.Kind === 'Received' ? body.Quantity : -body.Quantity;
    const cost = body.TotalCost === null ? {} : { cost: Math.round(body.TotalCost / body.Quantity * 100) / 100 };
    addStockChange(body.ProductId, quantity, body.Kind, body.Date, [body.Supplier, body.Note].filter(Boolean).join(', '), cost);
    if (body.ExpenseMethod) {
      const expenses = readExpenses();
      writeExpenses([...expenses, {
        expenseId: Math.max(0, ...expenses.map(e => e.expenseId)) + 1, date: body.Date, category: 'Products for sale', amount: body.TotalCost,
        paidTo: body.Supplier, method: body.ExpenseMethod, billNo: '', note: `${body.Quantity} × ${product.name}`
      }]);
    }
    return null;
  },
  'GET api/Product': () => readProducts(),
  'POST api/Product': body => {
    const list = readProducts();
    const { openingStock, ...product } = camelCase(body) as any;
    const productId = Math.max(0, ...list.map(p => p.productId)) + 1;
    writeProducts([...list, { ...product, productId, stock: 0 }]);
    if (openingStock) {
      addStockChange(productId, openingStock, 'Opening stock', daysFromToday(0), '');
    }
    return { productId };
  },
  'PUT api/Product/': (body, id) => {
    const { openingStock, ...product } = camelCase(body) as any;
    writeProducts(readProducts().map(p => p.productId === id ? { ...product, stock: p.stock } : p));
    return null;
  },
  'DELETE api/Product/': (_, id) => {
    writeProducts(readProducts().filter(p => p.productId !== id));
    writeStockChanges(readStockChanges().filter(c => c.productId !== id));
    return null;
  },
  'GET api/Salary/': (_, id) => readSalaries().find(s => s.salaryId === id) ?? null,
  'GET api/Salary': (_body, _id, call) => readSalaries().filter(s => s.month === new URLSearchParams(call.split('?')[1]).get('month')),
  'POST api/Salary': body => {
    const list = readSalaries();
    const added: any = { ...camelCase(body), salaryId: Math.max(0, ...list.map(s => s.salaryId)) + 1 };
    const expenses = readExpenses();
    writeSalaries([...list, added]);
    writeExpenses([...expenses, salaryExpense(added, Math.max(0, ...expenses.map(e => e.expenseId)) + 1)]);
    return added;
  },
  'DELETE api/Salary/': (_, id) => {
    writeExpenses(readExpenses().filter(e => e.salaryId !== id));
    writeSalaries(readSalaries().filter(s => s.salaryId !== id));
    return null;
  },
  'GET api/Expense': (_body, _id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    return readExpenses().filter(e => e.date >= query.get('from')! && e.date <= query.get('to')!);
  },
  'POST api/Expense': body => {
    const list = readExpenses();
    const added: any = { ...camelCase(body), expenseId: Math.max(0, ...list.map(e => e.expenseId)) + 1 };
    writeExpenses([...list, added]);
    return added;
  },
  'PUT api/Expense/': (body, id) => {
    writeExpenses(readExpenses().map(e => e.expenseId === id ? camelCase(body) as any : e));
    return body;
  },
  'DELETE api/Expense/': (_, id) => {
    writeExpenses(readExpenses().filter(e => e.expenseId !== id));
    return null;
  },
  'GET api/Measurement': (_body, _id, call) => {
    const userId = Number(new URLSearchParams(call.split('?')[1]).get('userId'));
    return readMeasurements().filter(m => !userId || m.userId === userId);
  },
  'POST api/Measurement': body => {
    const list = readMeasurements();
    const added: any = { ...camelCase(body), measurementId: Math.max(0, ...list.map(m => m.measurementId)) + 1 };
    writeMeasurements([...list, added]);
    return added;
  },
  'PUT api/Measurement/': (body, id) => {
    writeMeasurements(readMeasurements().map(m => m.measurementId === id ? camelCase(body) as any : m));
    return body;
  },
  'DELETE api/Measurement/': (_, id) => {
    writeMeasurements(readMeasurements().filter(m => m.measurementId !== id));
    return null;
  },
  'GET api/DietAssignment': () => readDietAssignments(),
  'POST api/DietAssignment': body => {
    const list = readDietAssignments();
    const user = readUsers().find(u => u.userId === body.UserId);
    const added: any = {
      ...camelCase(body), assignmentId: Math.max(0, ...list.map(a => a.assignmentId)) + 1, memberName: `${user.firstName} ${user.lastName}`
    };
    writeDietAssignments([...list.filter(a => a.userId !== body.UserId), added]);
    return added;
  },
  'DELETE api/DietAssignment/': (_, id) => {
    writeDietAssignments(readDietAssignments().filter(a => a.assignmentId !== id));
    return null;
  },
  'GET api/Diet': () => readDiets(),
  'POST api/Diet': body => {
    const list = readDiets();
    const added = { ...camelCaseAll(body), dietId: Math.max(0, ...list.map(d => d.dietId)) + 1 };
    writeDiets([...list, added]);
    return added;
  },
  'PUT api/Diet/': (body, id) => {
    writeDiets(readDiets().map(d => d.dietId === id ? camelCaseAll(body) : d));
    return body;
  },
  'DELETE api/Diet/': (_, id) => {
    writeDiets(readDiets().filter(d => d.dietId !== id));
    writeDietAssignments(readDietAssignments().filter(a => a.dietId !== id));
    return null;
  },
  'GET api/Exercise': () => readExercises(),
  'POST api/Exercise': body => {
    const list = readExercises();
    const added: any = { ...camelCase(body), exerciseId: Math.max(0, ...list.map(e => e.exerciseId)) + 1 };
    writeExercises([...list, added]);
    return added;
  },
  'PUT api/Exercise/': (body, id) => {
    writeExercises(readExercises().map(e => e.exerciseId === id ? camelCase(body) as any : e));
    return body;
  },
  'DELETE api/Exercise/': (_, id) => {
    writeExercises(readExercises().filter(e => e.exerciseId !== id));
    return null;
  },
  'GET api/WorkoutAssignment': () => readWorkoutAssignments(),
  'POST api/WorkoutAssignment': body => {
    const list = readWorkoutAssignments();
    const user = readUsers().find(u => u.userId === body.UserId);
    const added: any = {
      ...camelCase(body), assignmentId: Math.max(0, ...list.map(a => a.assignmentId)) + 1, memberName: `${user.firstName} ${user.lastName}`
    };
    writeWorkoutAssignments([...list.filter(a => a.userId !== body.UserId), added]);
    return added;
  },
  'DELETE api/WorkoutAssignment/': (_, id) => {
    writeWorkoutAssignments(readWorkoutAssignments().filter(a => a.assignmentId !== id));
    return null;
  },
  'GET api/Workout': () => readWorkouts(),
  'POST api/Workout': body => {
    const list = readWorkouts();
    const added = { ...camelCaseAll(body), workoutId: Math.max(0, ...list.map(w => w.workoutId)) + 1 };
    writeWorkouts([...list, added]);
    return added;
  },
  'PUT api/Workout/': (body, id) => {
    writeWorkouts(readWorkouts().map(w => w.workoutId === id ? camelCaseAll(body) : w));
    return body;
  },
  'DELETE api/Workout/': (_, id) => {
    writeWorkouts(readWorkouts().filter(w => w.workoutId !== id));
    writeWorkoutAssignments(readWorkoutAssignments().filter(a => a.workoutId !== id));
    return null;
  },
  'GET api/PtPlan': () => readPtPlans(),
  'POST api/PtPlan/Session': body => updatePtPlans(plan => plan.planId !== body.PlanId ? {} : {
    sessions: [...plan.sessions, {
      sessionId: Math.max(0, ...readPtPlans().flatMap(p => p.sessions.map(s => s.sessionId))) + 1,
      date: body.Date, start: body.Start, minutes: body.Minutes, status: 'Planned'
    }]
  }),
  'PUT api/PtPlan/Session/': (body, id) =>
    updatePtPlans(plan => ({ sessions: plan.sessions.map(s => s.sessionId === id ? { ...s, status: body.Status } : s) })),
  'DELETE api/PtPlan/Session/': (_, id) => updatePtPlans(plan => ({ sessions: plan.sessions.filter(s => s.sessionId !== id) })),
  'POST api/PtPlan': body => {
    const list = readPtPlans();
    const user = readUsers().find(u => u.userId === body.UserId);
    const added: any = {
      ...camelCase(body), planId: Math.max(0, ...list.map(p => p.planId)) + 1, memberName: `${user.firstName} ${user.lastName}`, sessions: []
    };
    writePtPlans([...list, added]);
    return added;
  },
  'PUT api/PtPlan/': (body, id) => updatePtPlans(plan => plan.planId === id ? camelCase(body) : {}),
  'DELETE api/PtPlan/': (_, id) => {
    writePtPlans(readPtPlans().filter(p => p.planId !== id));
    return null;
  },
  'GET api/ClassBooking': (_, id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    return readClassBookings().filter(b => b.date >= query.get('from')! && b.date <= query.get('to')!);
  },
  'POST api/ClassBooking': body => {
    const list = readClassBookings();
    const user = readUsers().find(u => u.userId === body.UserId);
    const added: IClassBooking = {
      bookingId: Math.max(0, ...list.map(b => b.bookingId)) + 1, classId: body.ClassId, date: body.Date,
      userId: body.UserId, memberName: `${user.firstName} ${user.lastName}`
    };
    writeClassBookings([...list, added]);
    return added;
  },
  'DELETE api/ClassBooking/': (_, id) => {
    writeClassBookings(readClassBookings().filter(b => b.bookingId !== id));
    return null;
  },
  'GET api/Class': () => readClasses(),
  'POST api/Class': body => {
    const list = readClasses();
    const added: any = { ...camelCase(body), classId: Math.max(0, ...list.map(c => c.classId)) + 1 };
    writeClasses([...list, added]);
    return added;
  },
  'PUT api/Class/': (body, id) => {
    writeClasses(readClasses().map(c => c.classId === id ? camelCase(body) as any : c));
    writeClassBookings(readClassBookings().filter(b =>
      b.classId !== id || b.date < daysFromToday(0) || body.Days.includes(weekDayOf(fromDay(b.date)))));
    return body;
  },
  'DELETE api/Class/': (_, id) => {
    writeClasses(readClasses().filter(c => c.classId !== id));
    writeClassBookings(readClassBookings().filter(b => b.classId !== id));
    return null;
  },
  'GET api/Attendance': (_, id, call) => {
    const query = new URLSearchParams(call.split('?')[1]);
    return readVisits().filter(v => v.checkIn.slice(0, 10) >= query.get('from')! && v.checkIn.slice(0, 10) <= query.get('to')!);
  },
  'POST api/Attendance/CheckOut/': (body, id) => {
    writeVisits(readVisits().map(v => v.visitId === id ? { ...v, checkOut: body.CheckOut } : v));
    return null;
  },
  'POST api/Attendance': body => {
    const list = readVisits();
    const user = readUsers().find(u => u.userId === body.UserId);
    const added: IVisit = {
      visitId: Math.max(0, ...list.map(v => v.visitId)) + 1, userId: body.UserId,
      memberName: `${user.firstName} ${user.lastName}`, checkIn: body.CheckIn, checkOut: null
    };
    writeVisits([...list, added]);
    return added;
  },
  'DELETE api/Attendance/': (_, id) => {
    writeVisits(readVisits().filter(v => v.visitId !== id));
    return null;
  },
  'GET api/Package': () => readPackages(),
  'POST api/Package': body => {
    const list = readPackages();
    const added = { ...body, id: Math.max(0, ...list.map(p => p.id)) + 1 };
    writePackages([...list, added]);
    return added;
  },
  'PUT api/Package/': (body, id) => {
    writePackages(readPackages().map(p => p.id === id ? body : p));
    return body;
  },
  'DELETE api/Package/': (_, id) => {
    writePackages(readPackages().filter(p => p.id !== id));
    return null;
  },
  'GET api/MessageSettings': () => readMessageSettings(),
  'PUT api/MessageSettings': body => {
    save('mock-message-settings', JSON.stringify([camelCaseAll(body)]));
    return null;
  },
  'PUT api/MessageConsent/': (body, id) => {
    updateUser(id, () => ({ messagesOk: body.Agreed }));
    return null;
  },
  'GET api/Message': () => {
    const list = readMessages();
    writeMessages(list);
    return list;
  },
  'PUT api/Message/Status': body => {
    writeMessages(readMessages().map(m => body.MessageIds.includes(m.messageId)
      ? { ...m, channel: body.Channel ?? m.channel, status: body.Status, doneAt: body.Status === 'To send' ? null : toTime(new Date()) } : m));
    return null;
  },
  'GET api/Campaign': () => readCampaigns(),
  'POST api/Campaign': body => {
    const list = readCampaigns();
    const added: any = { ...camelCase(body), campaignId: Math.max(0, ...list.map(c => c.campaignId)) + 1 };
    writeCampaigns([...list, added]);
    return added;
  },
  'PUT api/Campaign/': (body, id) => {
    writeCampaigns(readCampaigns().map(c => c.campaignId === id ? camelCase(body) as any : c));
    return null;
  },
  'DELETE api/Campaign/': (_, id) => {
    writeCampaigns(readCampaigns().filter(c => c.campaignId !== id));
    return null;
  },
  'GET api/Master/GetAllMasters': () => ({ response: [] }),
};

/** Never active in a production build, even if the flag is left on. */
export const isMockApiOn = () => isDevMode() && environment.useMockApi;

export const MockApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isMockApiOn() || !request.url.startsWith(environment.endPointUrl)) {
    return next(request);
  }
  const call = `${request.method} ${request.url.slice(environment.endPointUrl.length)}`;
  const key = Object.keys(mocks).find(k => call.startsWith(k));
  if (!key) {
    console.warn(`[mock API] No sample data for "${call}", calling the real API.`);
    return next(request);
  }
  gymCode = request.headers.get(gymHeader) ?? firstGym;
  const id = Number(call.split('/').pop());
  return of(new HttpResponse({ status: 200, url: request.url, body: mocks[key](request.body, id, call) })).pipe(delay(200));
};

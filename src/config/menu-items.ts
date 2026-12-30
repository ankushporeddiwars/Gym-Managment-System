import { MenuModel } from '../app/dataModels/common/common';
import { PlannedModuleKey, plannedModules } from './planned-modules';

let nextId = 1;
const page = (displayName: string, path: string): MenuModel =>
    ({ menuId: nextId++, displayName, route: `/main/${path}` });
const planned = (key: PlannedModuleKey): MenuModel => page(plannedModules[key].title, key);
const group = (displayName: string, ...children: MenuModel[]): MenuModel =>
    ({ menuId: nextId++, displayName, children });

/** The left panel. `page` is a built route, `planned` opens the placeholder page. */
export const menuItems: MenuModel[] = [
    page('Dashboard', 'dashboard'),
    group('Members',
        page('User Registration', 'registration'),
        page('All Users', 'allUsers'),
        page('Find Members', 'searchMembers'),
        page('User Renewal', 'renewal'),
        planned('membershipChanges')),
    group('Enquiries',
        page('Enquiry', 'enquiry'),
        planned('followUps')),
    group('Attendance',
        planned('checkIn'),
        planned('attendanceHistory')),
    group('Classes & Training',
        planned('classSchedule'),
        planned('classBookings'),
        planned('ptSessions'),
        planned('workoutPlans'),
        planned('dietPlans'),
        planned('bodyProgress')),
    group('Billing',
        page('Payments', 'payments'),
        page('Pending Fees', 'pendingFees'),
        page('Print Receipt', 'printReceipt'),
        planned('expenses')),
    group('Staff & Trainers',
        page('Trainer Details', 'trainerDetails'),
        planned('staff'),
        planned('staffAttendance'),
        planned('payroll')),
    group('Store',
        planned('products'),
        planned('sales')),
    group('Equipment',
        planned('equipment'),
        planned('maintenance')),
    group('Communication',
        planned('messages'),
        planned('reminders')),
    group('Reports',
        planned('revenueReport'),
        planned('membershipReport'),
        page('Export Data', 'exportData')),
    group('Master',
        page('Packages', 'masters/package'),
        planned('classTypes'),
        planned('offers')),
    group('Settings',
        page('Gym Settings', 'setting'),
        planned('branches'),
        planned('userRoles')),
];

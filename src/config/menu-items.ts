import { MenuModel } from '../app/dataModels/common/common';
import { IconName } from '../app/main/shared/icon/icon.component';
import { PlannedModuleKey, plannedModules } from './planned-modules';

let nextId = 1;
const page = (displayName: string, path: string, icon?: IconName): MenuModel =>
    ({ menuId: nextId++, displayName, route: `/main/${path}`, icon });
const soon = (item: MenuModel): MenuModel => ({ ...item, soon: true });
const planned = (key: PlannedModuleKey): MenuModel => soon(page(plannedModules[key].title, key));
const group = (displayName: string, icon: IconName, ...children: MenuModel[]): MenuModel =>
    ({ menuId: nextId++, displayName, icon, children });

/** The left panel. `page` is a built route, `planned` opens the placeholder page. */
export const menuItems: MenuModel[] = [
    page('Dashboard', 'dashboard', 'dashboard'),
    group('Members', 'members',
        page('User Registration', 'registration'),
        page('All Users', 'allUsers'),
        page('Find Members', 'searchMembers'),
        page('User Renewal', 'renewal'),
        page('Freeze or Cancel', 'membershipChanges')),
    group('Enquiries', 'enquiries',
        page('Enquiry', 'enquiry'),
        page('Follow Ups', 'followUps')),
    group('Attendance', 'attendance',
        page('Member Check-in', 'checkIn'),
        page('Attendance History', 'attendanceHistory')),
    group('Classes & Training', 'classes',
        page('Class Schedule', 'classSchedule'),
        page('Class Bookings', 'classBookings'),
        page('Personal Training', 'ptSessions'),
        page('Workout Plans', 'workoutPlans'),
        page('Diet Plans', 'dietPlans'),
        page('Body Progress', 'bodyProgress')),
    group('Billing', 'billing',
        page('Payments', 'payments'),
        page('Pending Fees', 'pendingFees'),
        page('Print Receipt', 'printReceipt'),
        page('Expenses', 'expenses')),
    group('Staff & Trainers', 'staff',
        page('Staff', 'staff'),
        page('Staff Attendance', 'staffAttendance'),
        page('Payroll', 'payroll')),
    group('Store', 'store',
        page('Products & Stock', 'products'),
        page('Sales Counter', 'sales')),
    group('Equipment', 'equipment',
        planned('equipment'),
        planned('maintenance')),
    group('Communication', 'communication',
        page('Messages', 'messages'),
        page('Offers, Events & Wishes', 'campaigns'),
        page('Automatic Reminders', 'reminders')),
    group('Reports', 'reports',
        planned('revenueReport'),
        planned('membershipReport'),
        soon(page('Export Data', 'exportData'))),
    group('Master', 'master',
        page('Packages', 'masters/package'),
        planned('classTypes'),
        planned('offers')),
    group('Settings', 'settings',
        page('Gym Settings', 'setting'),
        page('Gym Website', 'website'),
        planned('branches'),
        page('Users & Roles', 'userRoles')),
];

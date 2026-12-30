/**
 * Modules that are in the menu but not built yet. Each one opens the "planned" page.
 * When a module is built: delete it here, add its real route in app.routes.ts and
 * its link in menu-items.ts.
 */
export interface PlannedModule {
    title: string;
    /** What the page will do, shown on the planned page. */
    features: string[];
}

export const plannedModules = {
    membershipChanges: { title: 'Freeze or Cancel', features: ['Freeze and resume a membership', 'Upgrade, downgrade or transfer', 'Cancel with a reason'] },
    followUps: { title: 'Follow-ups', features: ['Calls and visits due today', 'Trial visits', 'Convert an enquiry to a member'] },
    checkIn: { title: 'Member Check-in', features: ['Check in by member ID, phone or QR code', 'Warn on expired membership or pending fees'] },
    attendanceHistory: { title: 'Attendance History', features: ['Daily and monthly attendance', 'Members who stopped coming'] },
    classSchedule: { title: 'Class Schedule', features: ['Weekly timetable', 'Trainer, room and capacity for each class'] },
    classBookings: { title: 'Class Bookings', features: ['Book and cancel a place', 'Waiting list'] },
    ptSessions: { title: 'Personal Training', features: ['Assign a trainer', 'Sessions used and remaining'] },
    workoutPlans: { title: 'Workout Plans', features: ['Exercise library', 'Assign a plan to a member'] },
    dietPlans: { title: 'Diet Plans', features: ['Meal plan templates', 'Assign a plan to a member'] },
    bodyProgress: { title: 'Body Progress', features: ['Weight and body measurements', 'Progress over time'] },
    expenses: { title: 'Expenses', features: ['Rent, electricity and other costs', 'Monthly totals by category'] },
    staff: { title: 'Staff', features: ['Staff profiles and documents', 'Shifts'] },
    staffAttendance: { title: 'Staff Attendance', features: ['Daily attendance', 'Leave requests'] },
    payroll: { title: 'Payroll', features: ['Monthly salary', 'Trainer commission'] },
    products: { title: 'Products & Stock', features: ['Supplements and merchandise', 'Low stock warning'] },
    sales: { title: 'Sales Counter', features: ['Sell products at the front desk', 'Daily sales'] },
    equipment: { title: 'Equipment List', features: ['Machines, purchase date and warranty'] },
    maintenance: { title: 'Maintenance', features: ['Service schedule', 'Repairs and their cost'] },
    messages: { title: 'Messages', features: ['Send WhatsApp, SMS or email to members', 'Announcements'] },
    reminders: { title: 'Automatic Reminders', features: ['Membership expiry and pending fees', 'Birthday wishes'] },
    revenueReport: { title: 'Revenue Report', features: ['Income, expenses and profit', 'Revenue by package'] },
    membershipReport: { title: 'Membership Report', features: ['New, active, expiring and lost members', 'Enquiry conversion'] },
    offers: { title: 'Offers & Discounts', features: ['Discount codes', 'Seasonal offers and referrals'] },
    classTypes: { title: 'Class Types', features: ['Yoga, Zumba, spinning and others', 'Rooms'] },
    branches: { title: 'Branches', features: ['Gym locations', 'Staff and members of each branch'] },
    userRoles: { title: 'Users & Roles', features: ['Logins for staff', 'What each role can see and change'] },
} satisfies Record<string, PlannedModule>;

export type PlannedModuleKey = keyof typeof plannedModules;

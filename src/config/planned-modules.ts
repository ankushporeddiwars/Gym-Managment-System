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

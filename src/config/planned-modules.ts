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
    equipment: { title: 'Equipment List', features: ['Machines, purchase date and warranty'] },
    maintenance: { title: 'Maintenance', features: ['Service schedule', 'Repairs and their cost'] },
    revenueReport: { title: 'Revenue Report', features: ['Income, expenses and profit', 'Revenue by package'] },
    membershipReport: { title: 'Membership Report', features: ['New, active, expiring and lost members', 'Enquiry conversion'] },
    offers: { title: 'Offers & Discounts', features: ['Discount codes', 'Seasonal offers and referrals'] },
    classTypes: { title: 'Class Types', features: ['Yoga, Zumba, spinning and others', 'Rooms'] },
    branches: { title: 'Branches', features: ['Gym locations', 'Staff and members of each branch'] },
} satisfies Record<string, PlannedModule>;

export type PlannedModuleKey = keyof typeof plannedModules;

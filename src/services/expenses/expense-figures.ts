import { IExpense } from '../../app/dataModels/models/IExpense';
import { toDay } from '../members/member-status';

/** Rounded to paise, so 0.1 + 0.2 stays 0.3. */
export const sumOf = (expenses: IExpense[]): number =>
    Math.round(expenses.reduce((sum, e) => sum + e.amount, 0) * 100) / 100;

export interface MonthTotal {
    /** "2026-12" */
    month: string;
    amount: number;
    future: boolean;
}

/** The twelve months of a year. */
export function monthTotals(expenses: IExpense[], year: number, now = new Date()): MonthTotal[] {
    const current = toDay(now).slice(0, 7);
    return Array.from({ length: 12 }, (_, i) => {
        const month = `${year}-${String(i + 1).padStart(2, '0')}`;
        return { month, amount: sumOf(expenses.filter(e => e.date.startsWith(month))), future: month > current };
    });
}

export interface CategoryTotal {
    category: string;
    amount: number;
    /** Percent of everything. */
    share: number;
}

/** The largest first. */
export function categoryTotals(expenses: IExpense[]): CategoryTotal[] {
    const total = sumOf(expenses);
    return Array.from(new Set(expenses.map(e => e.category))).map(category => {
        const amount = sumOf(expenses.filter(e => e.category === category));
        return { category, amount, share: total ? Math.round(amount / total * 100) : 0 };
    }).sort((a, b) => b.amount - a.amount);
}

/** True when every word is somewhere in the expense. */
export function matchesExpense(expense: IExpense, text: string): boolean {
    const all = [expense.category, expense.paidTo, expense.billNo, expense.note, expense.method, expense.amount].join(' ').toLowerCase();
    return text.trim().toLowerCase().split(/\s+/).every(word => all.includes(word));
}

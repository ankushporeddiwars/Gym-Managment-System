import { IExpense } from '../../app/dataModels/models/IExpense';
import { categoryTotals, matchesExpense, monthTotals, sumOf } from './expense-figures';

const expense = (date: string, category: string, amount: number): IExpense =>
  ({ expenseId: 1, date, category, amount, paidTo: 'City Power', method: 'UPI', billNo: 'B-7', note: '' });
const list = [expense('2026-01-05', 'Rent', 300), expense('2026-03-31', 'Rent', 300), expense('2026-03-01', 'Cleaning', 200)];

describe('expense figures', () => {
  it('adds up without rounding mistakes', () => {
    expect(sumOf([expense('', '', 0.1), expense('', '', 0.2)])).toBe(0.3);
  });

  it('gives every month of the year', () => {
    const months = monthTotals(list, 2026, new Date(2026, 3, 30));
    expect(months.length).toBe(12);
    expect(months.slice(0, 5).map(m => [m.month, m.amount, m.future])).toEqual(
      [['2026-01', 300, false], ['2026-02', 0, false], ['2026-03', 500, false], ['2026-04', 0, false], ['2026-05', 0, true]]);
  });

  it('puts the largest category first', () => {
    expect(categoryTotals(list)).toEqual([{ category: 'Rent', amount: 600, share: 75 }, { category: 'Cleaning', amount: 200, share: 25 }]);
    expect(categoryTotals([])).toEqual([]);
  });

  it('finds an expense by any of its words', () => {
    expect(matchesExpense(list[0], 'power b-7')).toBeTrue();
    expect(matchesExpense(list[0], 'power cash')).toBeFalse();
    expect(matchesExpense(list[0], ' ')).toBeTrue();
  });
});

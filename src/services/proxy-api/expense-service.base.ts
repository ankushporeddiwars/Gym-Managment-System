import { Observable } from 'rxjs';
import { IExpense, ISaveExpense } from '../../app/dataModels/models/IExpense';

export abstract class ExpenseServiceBase {
    /** Both days included, written as "2026-12-31". */
    abstract getExpenses(from: string, to: string): Observable<IExpense[]>;
    abstract add(expense: ISaveExpense): Observable<any>;
    abstract update(expense: ISaveExpense): Observable<any>;
    abstract remove(expenseId: number): Observable<any>;
}

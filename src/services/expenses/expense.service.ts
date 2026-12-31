import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IExpense, ISaveExpense } from '../../app/dataModels/models/IExpense';
import { ExpenseServiceBase } from '../proxy-api/expense-service.base';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService extends ExpenseServiceBase {
  private readonly url = `${environment.endPointUrl}api/Expense`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getExpenses(from: string, to: string): Observable<IExpense[]> {
    return this.httpClient.get<IExpense[]>(`${this.url}?from=${from}&to=${to}`);
  }

  override add(expense: ISaveExpense): Observable<any> {
    return this.httpClient.post(this.url, expense);
  }

  override update(expense: ISaveExpense): Observable<any> {
    return this.httpClient.put(`${this.url}/${expense.ExpenseId}`, expense);
  }

  override remove(expenseId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${expenseId}`);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ISalary, ISaveSalary } from '../../app/dataModels/models/ISalary';
import { SalaryServiceBase } from '../proxy-api/salary-service.base';

@Injectable({
  providedIn: 'root'
})
export class SalaryService extends SalaryServiceBase {
  private readonly url = `${environment.endPointUrl}api/Salary`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getSalaries(month: string): Observable<ISalary[]> {
    return this.httpClient.get<ISalary[]>(`${this.url}?month=${month}`);
  }

  override getSalary(salaryId: number): Observable<ISalary> {
    return this.httpClient.get<ISalary>(`${this.url}/${salaryId}`);
  }

  override pay(salary: ISaveSalary): Observable<any> {
    return this.httpClient.post(this.url, salary);
  }

  override remove(salaryId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${salaryId}`);
  }
}

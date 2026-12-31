import { Observable } from 'rxjs';
import { ISalary, ISaveSalary } from '../../app/dataModels/models/ISalary';

export abstract class SalaryServiceBase {
    /** What was paid for a month such as "2026-12". */
    abstract getSalaries(month: string): Observable<ISalary[]>;
    abstract getSalary(salaryId: number): Observable<ISalary>;
    /** Also adds the expense. */
    abstract pay(salary: ISaveSalary): Observable<any>;
    /** Also removes the expense. */
    abstract remove(salaryId: number): Observable<any>;
}

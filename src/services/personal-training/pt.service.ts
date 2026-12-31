import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IPtPlan, ISavePtPlan, ISavePtSession, SessionStatus } from '../../app/dataModels/models/IPtPlan';
import { PtServiceBase } from '../proxy-api/pt-service.base';

@Injectable({
  providedIn: 'root'
})
export class PtService extends PtServiceBase {
  private readonly url = `${environment.endPointUrl}api/PtPlan`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getPlans(): Observable<IPtPlan[]> {
    return this.httpClient.get<IPtPlan[]>(this.url);
  }

  override add(plan: ISavePtPlan): Observable<any> {
    return this.httpClient.post(this.url, plan);
  }

  override update(plan: ISavePtPlan): Observable<any> {
    return this.httpClient.put(`${this.url}/${plan.PlanId}`, plan);
  }

  override remove(planId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${planId}`);
  }

  override addSession(session: ISavePtSession): Observable<any> {
    return this.httpClient.post(`${this.url}/Session`, session);
  }

  override setStatus(sessionId: number, status: SessionStatus): Observable<any> {
    return this.httpClient.put(`${this.url}/Session/${sessionId}`, { Status: status });
  }

  override cancelSession(sessionId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/Session/${sessionId}`);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ICancelMembership, IFreeze, IResume } from '../../app/dataModels/models/IMembershipChange';
import { MembershipServiceBase } from '../proxy-api/membership-service.base';

@Injectable({
  providedIn: 'root'
})
export class MembershipService extends MembershipServiceBase {
  private readonly url = `${environment.endPointUrl}api/Membership`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override freeze(change: IFreeze): Observable<any> {
    return this.httpClient.post(`${this.url}/Freeze`, change);
  }

  override resume(change: IResume): Observable<any> {
    return this.httpClient.post(`${this.url}/Resume`, change);
  }

  override cancel(change: ICancelMembership): Observable<any> {
    return this.httpClient.post(`${this.url}/Cancel`, change);
  }
}

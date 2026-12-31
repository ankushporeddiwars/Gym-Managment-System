import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IEnquiry, ISaveEnquiry, ISaveFollowUp } from '../../app/dataModels/models/IEnquiry';
import { EnquiryServiceBase } from '../proxy-api/enquiry-service.base';

@Injectable({
  providedIn: 'root'
})
export class EnquiryService extends EnquiryServiceBase {
  private readonly url = `${environment.endPointUrl}api/Enquiry`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getEnquiries(): Observable<IEnquiry[]> {
    return this.httpClient.get<IEnquiry[]>(this.url);
  }

  override add(enquiry: ISaveEnquiry): Observable<any> {
    return this.httpClient.post(this.url, enquiry);
  }

  override update(enquiry: ISaveEnquiry): Observable<any> {
    return this.httpClient.put(`${this.url}/${enquiry.EnquiryId}`, enquiry);
  }

  override addFollowUp(followUp: ISaveFollowUp): Observable<any> {
    return this.httpClient.post(`${this.url}/FollowUp`, followUp);
  }

  override markJoined(enquiryId: number): Observable<any> {
    return this.httpClient.post(`${this.url}/Joined/${enquiryId}`, {});
  }
}

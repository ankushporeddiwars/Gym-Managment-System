import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ICollectPayment, IPayment } from '../../app/dataModels/models/IPayment';
import { PaymentServiceBase } from '../proxy-api/payment-service.base';

@Injectable({
  providedIn: 'root'
})
export class PaymentService extends PaymentServiceBase {
  private readonly url = `${environment.endPointUrl}api/Payment`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getPayments(): Observable<IPayment[]> {
    return this.httpClient.get<IPayment[]>(this.url);
  }

  override getPayment(id: number): Observable<IPayment | null> {
    return this.httpClient.get<IPayment | null>(`${this.url}/${id}`);
  }

  override collect(payment: ICollectPayment): Observable<IPayment> {
    return this.httpClient.post<IPayment>(this.url, payment);
  }
}

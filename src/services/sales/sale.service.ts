import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { ISale, ISaveSale } from '../../app/dataModels/models/ISale';
import { SaleServiceBase } from '../proxy-api/sale-service.base';

@Injectable({
  providedIn: 'root'
})
export class SaleService extends SaleServiceBase {
  private readonly url = `${environment.endPointUrl}api/Sale`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getSales(from: string, to: string): Observable<ISale[]> {
    return this.httpClient.get<ISale[]>(`${this.url}?from=${from}&to=${to}`);
  }

  override getSale(saleId: number): Observable<ISale> {
    return this.httpClient.get<ISale>(`${this.url}/${saleId}`);
  }

  override add(sale: ISaveSale): Observable<ISale> {
    return this.httpClient.post<ISale>(this.url, sale);
  }

  override cancel(saleId: number): Observable<any> {
    return this.httpClient.put(`${this.url}/Cancel/${saleId}`, {});
  }
}

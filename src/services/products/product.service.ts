import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IProduct, ISaveProduct, ISaveStockChange, IStockChange } from '../../app/dataModels/models/IProduct';
import { ProductServiceBase } from '../proxy-api/product-service.base';

@Injectable({
  providedIn: 'root'
})
export class ProductService extends ProductServiceBase {
  private readonly url = `${environment.endPointUrl}api/Product`;
  private readonly stockUrl = `${environment.endPointUrl}api/ProductStock`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getProducts(): Observable<IProduct[]> {
    return this.httpClient.get<IProduct[]>(this.url);
  }

  override add(product: ISaveProduct): Observable<any> {
    return this.httpClient.post(this.url, product);
  }

  override update(product: ISaveProduct): Observable<any> {
    return this.httpClient.put(`${this.url}/${product.ProductId}`, product);
  }

  override remove(productId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${productId}`);
  }

  override getStockChanges(productId: number): Observable<IStockChange[]> {
    return this.httpClient.get<IStockChange[]>(`${this.stockUrl}?productId=${productId}`);
  }

  override changeStock(change: ISaveStockChange): Observable<any> {
    return this.httpClient.post(this.stockUrl, change);
  }
}

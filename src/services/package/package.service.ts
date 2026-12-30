import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IPackage } from '../../app/dataModels/models/IPackage';
import { PackageServiceBase } from '../proxy-api/package-service.base';

@Injectable({
  providedIn: 'root'
})
export class PackageService extends PackageServiceBase {
  private readonly url = `${environment.endPointUrl}api/Package`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getPackages(): Observable<IPackage[]> {
    return this.httpClient.get<IPackage[]>(this.url);
  }

  override savePackage(item: IPackage): Observable<IPackage> {
    return item.id
      ? this.httpClient.put<IPackage>(`${this.url}/${item.id}`, item)
      : this.httpClient.post<IPackage>(this.url, item);
  }

  override deletePackage(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.url}/${id}`);
  }
}

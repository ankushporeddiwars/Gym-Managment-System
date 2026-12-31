import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { map, Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IClient, ISaveClient } from '../../app/dataModels/models/IClient';
import { SellerServiceBase } from '../proxy-api/seller-service.base';

/** Kept apart from the "token" of a gym, so that neither can be used for the other. */
export const sellerCookie = 'sellerToken';
export const sellerUrl = `${environment.endPointUrl}api/Seller/`;

@Injectable({ providedIn: 'root' })
export class SellerService extends SellerServiceBase {
  private readonly http = inject(HttpClient);
  private readonly cookies = inject(CookieService);

  get isSignedIn(): boolean {
    return !!this.cookies.get(sellerCookie);
  }

  override login(userName: string, password: string): Observable<boolean> {
    return this.http.post<{ token: string } | null>(`${sellerUrl}Login`, { Username: userName, Password: password }).pipe(map(answer => {
      if (!answer?.token) {
        return false;
      }
      // Without a number of days it ends with the browser.
      this.cookies.set(sellerCookie, answer.token, { path: '/', sameSite: 'Strict', secure: true });
      return true;
    }));
  }

  override logout(): void {
    this.cookies.delete(sellerCookie, '/');
  }

  override getClients(): Observable<IClient[]> {
    return this.http.get<IClient[]>(`${sellerUrl}Client`);
  }

  override addClient(client: ISaveClient): Observable<any> {
    return this.http.post(`${sellerUrl}Client`, client);
  }

  override updateClient(client: ISaveClient): Observable<any> {
    return this.http.put(`${sellerUrl}Client/${client.Code}`, client);
  }
}

export const sellerGuard: CanActivateFn = () => inject(SellerService).isSignedIn || inject(Router).parseUrl('/clients/login');

import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { gymSettings } from '../../config/gym-settings';
import { IGymCard, IGymProfile, IPublicGym, ISaveWebsiteEnquiry } from '../../app/dataModels/models/IGym';
import { GymServiceBase } from '../proxy-api/gym-service.base';
import { pascalCaseAll } from './gym-page';

/** The gym of the signed-in user, by its code. */
export const gymCookie = 'gymCode';

/** The public pages of all gyms, and the details of the gym that is signed in. */
@Injectable({ providedIn: 'root' })
export class GymService extends GymServiceBase {
  private readonly http = inject(HttpClient);
  private readonly cookies = inject(CookieService);
  private readonly document = inject(DOCUMENT);
  private readonly inBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly publicUrl = `${environment.endPointUrl}api/Public/Gym`;
  private readonly ownUrl = `${environment.endPointUrl}api/GymProfile`;

  /** Null until somebody is signed in. */
  readonly profile = signal<IGymProfile | null>(null);
  private loadedFor: string | null = null;

  constructor() {
    super();
    if (this.inBrowser) {
      // Another gym was signed in in another tab: this tab must not save into it.
      this.document.addEventListener('visibilitychange', () => {
        if (!this.document.hidden && this.loadedFor !== null && this.loadedFor !== this.cookies.get(gymCookie)) {
          this.document.location.reload();
        }
      });
    }
  }

  override findGyms(search: string): Observable<IGymCard[]> {
    return this.http.get<IGymCard[]>(`${this.publicUrl}?search=${encodeURIComponent(search.trim())}`);
  }

  override getPublicGym(code: string): Observable<IPublicGym | null> {
    return this.http.get<IPublicGym | null>(`${this.publicUrl}/${encodeURIComponent(code)}`);
  }

  override sendEnquiry(code: string, enquiry: ISaveWebsiteEnquiry): Observable<any> {
    return this.http.post(`${this.publicUrl}/${encodeURIComponent(code)}/Enquiry`, enquiry);
  }

  /** Asks the server only once after signing in. Without an answer the names from src/config/gym-settings.ts stay. */
  override load(): Observable<IGymProfile | null> {
    const code = this.cookies.get(gymCookie);
    return this.profile() ? of(this.profile()) : this.http.get<IGymProfile | null>(this.ownUrl).pipe(
      tap(profile => {
        this.loadedFor = code;
        if (profile) {
          this.use(profile);
        }
      }),
      catchError(() => of(null)));
  }

  override save(profile: IGymProfile): Observable<any> {
    // The answer has the addresses of the new pictures.
    return this.http.put<IGymProfile | null>(this.ownUrl, pascalCaseAll(profile)).pipe(map(saved => this.use(saved ?? profile)));
  }

  /** Before somebody signs in, maybe to another gym. */
  clear(): void {
    this.profile.set(null);
    this.loadedFor = null;
    if (this.inBrowser) {
      localStorage.removeItem('masters');
    }
  }

  /** Receipts, messages and the side panel take the name from gymSettings. */
  private use(profile: IGymProfile): void {
    this.profile.set(profile);
    // On the server gymSettings would be shared by the visitors of all gyms.
    if (this.inBrowser) {
      this.document.title = profile.name;
      Object.assign(gymSettings, {
        name: profile.name, logoUrl: profile.logo, phone: profile.phone, address: [profile.address, profile.city].filter(Boolean).join(', ')
      });
    }
  }
}

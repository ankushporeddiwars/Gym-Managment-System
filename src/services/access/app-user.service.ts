import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IAccessTemplate, IAppUser, IMyAccess, ISaveAccessTemplate, ISaveAppUser } from '../../app/dataModels/models/IAppUser';
import { AppUserServiceBase } from '../proxy-api/app-user-service.base';

@Injectable({
  providedIn: 'root'
})
export class AppUserService extends AppUserServiceBase {
  private readonly users = `${environment.endPointUrl}api/AppUser`;
  private readonly templates = `${environment.endPointUrl}api/AccessTemplate`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getMyAccess(): Observable<IMyAccess> {
    return this.httpClient.get<IMyAccess>(`${this.users}/Me`);
  }

  override getUsers(): Observable<IAppUser[]> {
    return this.httpClient.get<IAppUser[]>(this.users);
  }

  override saveUser(user: ISaveAppUser): Observable<any> {
    return user.AppUserId ? this.httpClient.put(`${this.users}/${user.AppUserId}`, user) : this.httpClient.post(this.users, user);
  }

  override deleteUser(appUserId: number): Observable<any> {
    return this.httpClient.delete(`${this.users}/${appUserId}`);
  }

  override getTemplates(): Observable<IAccessTemplate[]> {
    return this.httpClient.get<IAccessTemplate[]>(this.templates);
  }

  override saveTemplate(template: ISaveAccessTemplate): Observable<IAccessTemplate> {
    return template.TemplateId
      ? this.httpClient.put<IAccessTemplate>(`${this.templates}/${template.TemplateId}`, template)
      : this.httpClient.post<IAccessTemplate>(this.templates, template);
  }

  override deleteTemplate(templateId: number): Observable<any> {
    return this.httpClient.delete(`${this.templates}/${templateId}`);
  }

  override saveHiddenPages(pages: string[]): Observable<any> {
    return this.httpClient.put(`${environment.endPointUrl}api/MenuSettings`, { HiddenPages: pages });
  }
}

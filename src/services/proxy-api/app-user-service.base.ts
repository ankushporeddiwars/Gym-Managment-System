import { Observable } from 'rxjs';
import { IAccessTemplate, IAppUser, IMyAccess, ISaveAccessTemplate, ISaveAppUser } from '../../app/dataModels/models/IAppUser';

export abstract class AppUserServiceBase {
    /** The signed-in user. */
    abstract getMyAccess(): Observable<IMyAccess>;
    abstract getUsers(): Observable<IAppUser[]>;
    /** Adds the user when AppUserId is 0. */
    abstract saveUser(user: ISaveAppUser): Observable<any>;
    abstract deleteUser(appUserId: number): Observable<any>;
    abstract getTemplates(): Observable<IAccessTemplate[]>;
    /** Adds the template when TemplateId is 0. Gives it back. */
    abstract saveTemplate(template: ISaveAccessTemplate): Observable<IAccessTemplate>;
    abstract deleteTemplate(templateId: number): Observable<any>;
    /** Pages that nobody sees. */
    abstract saveHiddenPages(pages: string[]): Observable<any>;
}

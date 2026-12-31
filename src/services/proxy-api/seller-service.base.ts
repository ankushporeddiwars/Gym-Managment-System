import { Observable } from 'rxjs';
import { IClient, ISaveClient } from '../../app/dataModels/models/IClient';

/** For the seller of the application, not for a gym. */
export abstract class SellerServiceBase {
    /** False when the name or password is wrong. */
    abstract login(userName: string, password: string): Observable<boolean>;
    abstract logout(): void;
    abstract getClients(): Observable<IClient[]>;
    /** Creates the gym with its page (hidden at first) and its first admin. */
    abstract addClient(client: ISaveClient): Observable<any>;
    abstract updateClient(client: ISaveClient): Observable<any>;
}

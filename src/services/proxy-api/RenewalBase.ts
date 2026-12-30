import { IRenewal } from '../../app/dataModels/models/IRenewal';
import {Observable} from 'rxjs';

export abstract class RenewalBase
{
    abstract getUserDetails(): Observable<any>;
    abstract renewMembership(renewal: IRenewal): Observable<any>;
}

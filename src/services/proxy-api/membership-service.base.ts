import { Observable } from 'rxjs';
import { ICancelMembership, IFreeze, IResume } from '../../app/dataModels/models/IMembershipChange';

export abstract class MembershipServiceBase {
    abstract freeze(change: IFreeze): Observable<any>;
    abstract resume(change: IResume): Observable<any>;
    abstract cancel(change: ICancelMembership): Observable<any>;
}

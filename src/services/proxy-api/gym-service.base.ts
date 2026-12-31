import { Observable } from 'rxjs';
import { IGymCard, IGymProfile, IPublicGym, ISaveWebsiteEnquiry } from '../../app/dataModels/models/IGym';

export abstract class GymServiceBase {
    /** For everybody, without signing in. */
    abstract findGyms(search: string): Observable<IGymCard[]>;
    /** Null when there is no gym with this code. */
    abstract getPublicGym(code: string): Observable<IPublicGym | null>;
    abstract sendEnquiry(code: string, enquiry: ISaveWebsiteEnquiry): Observable<any>;
    /** The gym of the signed-in user. */
    abstract load(): Observable<IGymProfile | null>;
    abstract save(profile: IGymProfile): Observable<any>;
}

import { Observable } from 'rxjs';
import { IEnquiry, ISaveEnquiry, ISaveFollowUp } from '../../app/dataModels/models/IEnquiry';

export abstract class EnquiryServiceBase {
    abstract getEnquiries(): Observable<IEnquiry[]>;
    abstract add(enquiry: ISaveEnquiry): Observable<any>;
    abstract update(enquiry: ISaveEnquiry): Observable<any>;
    abstract addFollowUp(followUp: ISaveFollowUp): Observable<any>;
    /** Closes the enquiry of somebody who has become a member. */
    abstract markJoined(enquiryId: number): Observable<any>;
}

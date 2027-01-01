import { Observable } from "rxjs";
import { ISaveMemberDetails } from "../../app/dataModels/models/IUser";

export abstract class AllUsersBase
{
    abstract getAllUserDetails(): Observable<any>;
    abstract updateDetails(userId: number, details: ISaveMemberDetails): Observable<any>;
}
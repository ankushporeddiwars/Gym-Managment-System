import { Observable } from 'rxjs';
import { IDiet, IDietAssignment, ISaveDiet, ISaveDietAssignment } from '../../app/dataModels/models/IDiet';

export abstract class DietServiceBase {
    abstract getDiets(): Observable<IDiet[]>;
    abstract add(diet: ISaveDiet): Observable<any>;
    abstract update(diet: ISaveDiet): Observable<any>;
    /** Also takes the plan away from the members who follow it. */
    abstract remove(dietId: number): Observable<any>;
    abstract getAssignments(): Observable<IDietAssignment[]>;
    /** Replaces the diet the member follows now, if there is one. */
    abstract assign(assignment: ISaveDietAssignment): Observable<any>;
    abstract unassign(assignmentId: number): Observable<any>;
}

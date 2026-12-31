import { Observable } from 'rxjs';
import { ISaveStaff, ISaveStaffDocument, IStaff, IStaffDocument } from '../../app/dataModels/models/IStaff';

export abstract class StaffServiceBase {
    /** Everybody, also those who left. */
    abstract getStaff(): Observable<IStaff[]>;
    abstract add(staff: ISaveStaff): Observable<any>;
    abstract update(staff: ISaveStaff): Observable<any>;
    /** Also deletes the documents. */
    abstract remove(staffId: number): Observable<any>;
    abstract getDocuments(staffId: number): Observable<IStaffDocument[]>;
    /** The file as base64 text. */
    abstract getFile(documentId: number): Observable<{ content: string }>;
    abstract addDocument(document: ISaveStaffDocument): Observable<any>;
    abstract removeDocument(documentId: number): Observable<any>;
}

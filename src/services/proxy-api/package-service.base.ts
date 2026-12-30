import { Observable } from 'rxjs';
import { IPackage } from '../../app/dataModels/models/IPackage';

export abstract class PackageServiceBase {
    abstract getPackages(): Observable<IPackage[]>;
    /** Adds the package when its id is 0, otherwise updates it. */
    abstract savePackage(item: IPackage): Observable<IPackage>;
    abstract deletePackage(id: number): Observable<void>;
}

import { Observable } from 'rxjs';
import { IMeasurement, ISaveMeasurement } from '../../app/dataModels/models/IMeasurement';

export abstract class MeasurementServiceBase {
    /** Of one member, or of everybody. */
    abstract getMeasurements(userId?: number): Observable<IMeasurement[]>;
    abstract add(measurement: ISaveMeasurement): Observable<any>;
    abstract update(measurement: ISaveMeasurement): Observable<any>;
    abstract remove(measurementId: number): Observable<any>;
}

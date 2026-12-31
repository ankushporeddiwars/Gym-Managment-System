import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IMeasurement, ISaveMeasurement } from '../../app/dataModels/models/IMeasurement';
import { MeasurementServiceBase } from '../proxy-api/measurement-service.base';

@Injectable({
  providedIn: 'root'
})
export class MeasurementService extends MeasurementServiceBase {
  private readonly url = `${environment.endPointUrl}api/Measurement`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getMeasurements(userId?: number): Observable<IMeasurement[]> {
    return this.httpClient.get<IMeasurement[]>(userId ? `${this.url}?userId=${userId}` : this.url);
  }

  override add(measurement: ISaveMeasurement): Observable<any> {
    return this.httpClient.post(this.url, measurement);
  }

  override update(measurement: ISaveMeasurement): Observable<any> {
    return this.httpClient.put(`${this.url}/${measurement.MeasurementId}`, measurement);
  }

  override remove(measurementId: number): Observable<any> {
    return this.httpClient.delete(`${this.url}/${measurementId}`);
  }
}

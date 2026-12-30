import { Observable } from 'rxjs';
import { ICollectPayment, IPayment } from '../../app/dataModels/models/IPayment';

export abstract class PaymentServiceBase {
    abstract getPayments(): Observable<IPayment[]>;
    abstract getPayment(id: number): Observable<IPayment | null>;
    /** Collects pending fees and answers with the saved payment. */
    abstract collect(payment: ICollectPayment): Observable<IPayment>;
}

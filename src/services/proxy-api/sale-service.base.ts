import { Observable } from 'rxjs';
import { ISale, ISaveSale } from '../../app/dataModels/models/ISale';

export abstract class SaleServiceBase {
    /** Both days included, written as "2026-12-31". */
    abstract getSales(from: string, to: string): Observable<ISale[]>;
    abstract getSale(saleId: number): Observable<ISale>;
    /** Gives back the saved sale with its receipt number. */
    abstract add(sale: ISaveSale): Observable<ISale>;
    /** Also puts the pieces back into the stock. */
    abstract cancel(saleId: number): Observable<any>;
}

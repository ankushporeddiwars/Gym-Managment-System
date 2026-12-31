import { Observable } from 'rxjs';
import { IProduct, ISaveProduct, ISaveStockChange, IStockChange } from '../../app/dataModels/models/IProduct';

export abstract class ProductServiceBase {
    abstract getProducts(): Observable<IProduct[]>;
    abstract add(product: ISaveProduct): Observable<any>;
    abstract update(product: ISaveProduct): Observable<any>;
    /** Also removes its stock history. */
    abstract remove(productId: number): Observable<any>;
    abstract getStockChanges(productId: number): Observable<IStockChange[]>;
    abstract changeStock(change: ISaveStockChange): Observable<any>;
}

import { IProduct } from '../../app/dataModels/models/IProduct';
import { toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';

/** The warning for an expiry date starts this many days before. */
export const expiryWarning = 30;

export type StockState = 'Out of stock' | 'Low stock' | '';
export const stockState = (product: IProduct): StockState =>
    product.stock <= 0 ? 'Out of stock' : product.stock <= product.lowStock ? 'Low stock' : '';

/** Only while there is something on the shelf. The product can still be sold on the expiry date itself. */
export function expiryState(product: IProduct, now = new Date()): 'Expired' | 'Expires soon' | '' {
    if (!product.expiresOn || product.stock <= 0) {
        return '';
    }
    return product.expiresOn < toDay(now) ? 'Expired' : product.expiresOn <= toDay(addDays(now, expiryWarning)) ? 'Expires soon' : '';
}

/** Somebody should order it or take it off the shelf. */
export const needsAttention = (product: IProduct, now = new Date()): boolean =>
    product.active && !!(stockState(product) || expiryState(product, now));

/** What the stock did cost. Products without a cost are left out. */
export const stockValue = (products: IProduct[]): number =>
    Math.round(products.reduce((sum, p) => sum + Math.max(0, p.stock) * (p.cost ?? 0), 0) * 100) / 100;

/** What is left of the price for one piece, or null when the cost is not known. */
export const profitOf = (product: IProduct): number | null =>
    product.cost === null ? null : Math.round((product.price - product.cost) * 100) / 100;

/** True when every word is somewhere in the name, category or code. */
export function matchesProduct(product: IProduct, text: string): boolean {
    const all = [product.name, product.category, product.code].join(' ').toLowerCase();
    return text.trim().toLowerCase().split(/\s+/).every(word => all.includes(word));
}

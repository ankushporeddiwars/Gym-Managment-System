import { PaymentMethod, paymentMethods } from '../../app/dataModels/models/IPayment';
import { IProduct } from '../../app/dataModels/models/IProduct';
import { ISale } from '../../app/dataModels/models/ISale';
import { expiryState } from '../products/product-figures';

/** Rounded to paise, so 0.1 + 0.2 stays 0.3. */
const round = (amount: number): number => Math.round(amount * 100) / 100;

/** What is in the basket. The products themselves come from the list, so price and stock are always the latest. */
export interface BasketItem {
    productId: number;
    quantity: number;
}

export interface BasketLine {
    product: IProduct;
    quantity: number;
    amount: number;
    /** More than there is, because somebody else sold some in the meantime. */
    tooMany: boolean;
}

/** Why a product cannot be sold, or "". */
export const whyNot = (product: IProduct, now = new Date()): string =>
    product.stock <= 0 ? 'Out of stock' : expiryState(product, now) === 'Expired' ? 'Expired' : '';

/** Sets the pieces of a product, never more than there are. 0 takes it out. */
export function setQuantity(basket: BasketItem[], product: IProduct, quantity: number): BasketItem[] {
    const { productId } = product;
    const item = { productId, quantity: Math.min(Math.floor(quantity) || 0, product.stock) };
    if (item.quantity <= 0) {
        return basket.filter(b => b.productId !== productId);
    }
    return basket.some(b => b.productId === productId) ? basket.map(b => b.productId === productId ? item : b) : [...basket, item];
}

/** Products that were deleted in the meantime are left out. */
export const basketLines = (basket: BasketItem[], products: IProduct[]): BasketLine[] => basket.flatMap(({ productId, quantity }) => {
    const product = products.find(p => p.productId === productId);
    return product ? [{ product, quantity, amount: round(product.price * quantity), tooMany: quantity > product.stock }] : [];
});

export const basketTotal = (lines: BasketLine[]): number => round(lines.reduce((sum, l) => sum + l.amount, 0));

/** Of the sales that were not cancelled. */
export function salesTotals(sales: ISale[]): { amount: number; count: number; methods: { method: PaymentMethod; amount: number }[] } {
    const valid = sales.filter(s => !s.cancelled);
    const sum = (list: ISale[]) => round(list.reduce((total, s) => total + s.amount, 0));
    return {
        amount: sum(valid), count: valid.length,
        methods: paymentMethods.map(method => ({ method, amount: sum(valid.filter(s => s.method === method)) })).filter(m => m.amount)
    };
}

/** How many pieces of every product were sold, the most first. */
export function piecesSold(sales: ISale[]): { name: string; quantity: number }[] {
    const pieces = new Map<string, number>();
    sales.filter(s => !s.cancelled).flatMap(s => s.items).forEach(i => pieces.set(i.name, (pieces.get(i.name) ?? 0) + i.quantity));
    return Array.from(pieces, ([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name));
}

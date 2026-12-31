import { IProduct } from '../../app/dataModels/models/IProduct';
import { ISale } from '../../app/dataModels/models/ISale';
import { basketLines, basketTotal, piecesSold, salesTotals, setQuantity, whyNot } from './sale-figures';

const product = (productId: number, extra: Partial<IProduct> = {}): IProduct => ({
  productId, name: `P${productId}`, category: '', code: '', price: 10.1, cost: 5, stock: 3, lowStock: 1, expiresOn: null, active: true, ...extra
});
const sale = (amount: number, method: ISale['method'], items: [string, number][], cancelled = false): ISale => ({
  saleId: 1, receiptNo: '', soldAt: '', userId: null, memberName: '', discount: 0, amount, method, cancelled,
  items: items.map(([name, quantity]) => ({ productId: 1, name, quantity, price: 1, cost: null }))
});

describe('sale figures', () => {
  it('fills the basket, up to the stock', () => {
    let basket = setQuantity([], product(1), 1);
    basket = setQuantity(basket, product(2), 2);
    expect(setQuantity(basket, product(1), 5)).toEqual([{ productId: 1, quantity: 3 }, { productId: 2, quantity: 2 }]);
    expect(setQuantity(basket, product(1), 0)).toEqual([{ productId: 2, quantity: 2 }]);
    expect(setQuantity(basket, product(1), NaN)).toEqual([{ productId: 2, quantity: 2 }]);
    expect(setQuantity([], product(3, { stock: 0 }), 1)).toEqual([]);
  });

  it('works out the lines with the latest price and stock', () => {
    const lines = basketLines([{ productId: 1, quantity: 3 }, { productId: 2, quantity: 2 }, { productId: 9, quantity: 1 }], [product(1), product(2, { stock: 1, price: 0.2 })]);
    expect(lines.map(l => [l.amount, l.tooMany])).toEqual([[30.3, false], [0.4, true]]);
    expect(basketTotal(lines)).toBe(30.7);
  });

  it('knows what cannot be sold', () => {
    const now = new Date(2026, 11, 5);
    expect(whyNot(product(1, { expiresOn: '2026-12-05' }), now)).toBe('');
    expect(whyNot(product(1, { expiresOn: '2026-12-04' }), now)).toBe('Expired');
    expect(whyNot(product(1, { stock: 0 }), now)).toBe('Out of stock');
  });

  it('adds up a day without cancelled sales', () => {
    const sales = [sale(100, 'Cash', [['Bar', 2]]), sale(50.5, 'UPI', [['Water', 3], ['Bar', 1]]), sale(20, 'Cash', [['Water', 1]]), sale(999, 'Card', [['Water', 50]], true)];
    expect(salesTotals(sales)).toEqual({ amount: 170.5, count: 3, methods: [{ method: 'Cash', amount: 120 }, { method: 'UPI', amount: 50.5 }] });
    expect(piecesSold(sales)).toEqual([{ name: 'Water', quantity: 4 }, { name: 'Bar', quantity: 3 }]);
  });
});

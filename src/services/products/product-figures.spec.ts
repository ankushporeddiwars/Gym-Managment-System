import { IProduct } from '../../app/dataModels/models/IProduct';
import { expiryState, matchesProduct, needsAttention, profitOf, stockState, stockValue } from './product-figures';

const now = new Date(2026, 11, 1);
const product = (extra: Partial<IProduct> = {}): IProduct => ({
  productId: 1, name: 'Whey Protein 1 kg', category: 'Protein and supplements', code: '8901', price: 2500, cost: 2000.5, stock: 10, lowStock: 3, expiresOn: null, active: true, ...extra
});

describe('product figures', () => {
  it('knows when little is left', () => {
    expect([10, 4, 3, 1, 0].map(stock => stockState(product({ stock })))).toEqual(['', '', 'Low stock', 'Low stock', 'Out of stock']);
    expect(stockState(product({ stock: 1, lowStock: 0 }))).toBe('');
  });

  it('knows what expires', () => {
    const state = (expiresOn: string | null, stock = 5) => expiryState(product({ expiresOn, stock }), now);
    expect(['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01', null].map(day => state(day))).toEqual(['Expired', 'Expires soon', 'Expires soon', '', '']);
    expect(state('2026-11-30', 0)).toBe('');
  });

  it('warns only about products that are sold', () => {
    expect(needsAttention(product({ stock: 0 }), now)).toBeTrue();
    expect(needsAttention(product({ expiresOn: '2026-12-10' }), now)).toBeTrue();
    expect(needsAttention(product({ stock: 0, active: false }), now)).toBeFalse();
    expect(needsAttention(product(), now)).toBeFalse();
  });

  it('works out value and profit', () => {
    expect(stockValue([product({ stock: 3 }), product({ stock: 5, cost: null }), product({ stock: -1 })])).toBe(6001.5);
    expect(profitOf(product())).toBe(499.5);
    expect(profitOf(product({ cost: null }))).toBeNull();
  });

  it('finds by name, category and code', () => {
    expect(matchesProduct(product(), ' whey SUPP')).toBeTrue();
    expect(matchesProduct(product(), '8901')).toBeTrue();
    expect(matchesProduct(product(), 'whey shaker')).toBeFalse();
  });
});

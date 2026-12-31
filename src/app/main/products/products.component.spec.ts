import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { toDay } from '../../../services/members/member-status';
import { ProductService } from '../../../services/products/product.service';
import { IProduct } from '../../dataModels/models/IProduct';
import { ProductFormComponent } from './product-form/product-form.component';
import { ProductPageComponent } from './product-page/product-page.component';
import { ProductsComponent } from './products.component';
import { StockFormComponent } from './stock-form/stock-form.component';

const product = (productId: number, name: string, extra: Partial<IProduct> = {}): IProduct => ({
  productId, name, category: 'Drinks', code: `C${productId}`, price: 100, cost: 60, stock: 10, lowStock: 3, expiresOn: null, active: true, ...extra
});
const products = [product(1, 'Water'), product(2, 'Shaker', { category: 'Accessories', stock: 2 }), product(3, 'Old Bar', { active: false, stock: 0 })];

describe('Products', () => {
  let service: jasmine.SpyObj<ProductService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let navigate: jasmine.Spy;
  let answer: boolean;
  let params: Record<string, string>;

  beforeEach(() => {
    params = {};
    service = jasmine.createSpyObj('ProductService', ['getProducts', 'add', 'update', 'remove', 'getStockChanges', 'changeStock']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getProducts.and.returnValue(of(products));
    service.getStockChanges.and.returnValue(of([
      { changeId: 1, productId: 1, date: '2026-11-01T00:00:00', kind: 'Opening stock', quantity: 12, stockAfter: 12, note: '' },
      { changeId: 2, productId: 1, date: '2026-11-05', kind: 'Damaged or lost', quantity: -2, stockAfter: 10, note: 'Leaking' }]));
    service.add.and.returnValue(of({ productId: 9 }));
    [service.update, service.remove, service.changeStock].forEach(s => s.and.returnValue(of(null)));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: ProductService, useValue: service },
        { provide: ActivatedRoute, useFactory: () => ({ paramMap: of(convertToParamMap(params)) }) },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
  });

  const open = <T>(type: new (...args: any[]) => T, productId?: number) => {
    params = productId ? { productId: String(productId) } : {};
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };
  const rows = (page: HTMLElement) => Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent!);

  describe('list', () => {
    it('shows what is sold and what needs attention', () => {
      const { page, component, fixture } = open(ProductsComponent);
      expect(rows(page).length).toBe(2);
      expect(page.textContent).toContain('₹720');
      component.part.set('Attention');
      fixture.detectChanges();
      expect(rows(page).length).toBe(1);
      expect(rows(page)[0]).toContain('Low stock');
      component.part.set('Old');
      fixture.detectChanges();
      expect(rows(page)[0]).toContain('Old Bar');
    });

    it('searches and filters', () => {
      const { page, component, fixture } = open(ProductsComponent);
      component.search.set('c2');
      fixture.detectChanges();
      expect(rows(page)[0]).toContain('Shaker');
      component.category.set('Drinks');
      fixture.detectChanges();
      expect(rows(page)[0]).toContain('No product matches');
    });

    it('says when loading fails', () => {
      service.getProducts.and.returnValue(throwError(() => new Error()));
      expect(open(ProductsComponent).page.textContent).toContain('could not be loaded');
    });
  });

  describe('page', () => {
    it('shows the product and its history, the latest first', () => {
      const { page } = open(ProductPageComponent, 1);
      expect(service.getStockChanges).toHaveBeenCalledOnceWith(1);
      expect(page.querySelector('dl')!.textContent).toContain('₹40');
      expect(rows(page)[0]).toContain('Leaking');
      expect(rows(page)[0]).toContain('–2');
      expect(rows(page)[1]).toContain('+12');
    });

    it('says when the product does not exist', () => {
      expect(open(ProductPageComponent, 77).page.textContent).toContain('does not exist');
    });

    it('asks before it deletes', () => {
      const { component } = open(ProductPageComponent, 1);
      answer = false;
      component.remove();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      component.remove();
      expect(service.remove).toHaveBeenCalledOnceWith(1);
      expect(navigate).toHaveBeenCalledWith(['/main/products']);
    });
  });

  describe('stock', () => {
    const openStock = () => {
      const all = open(ProductPageComponent, 1);
      return { ...all, stock: all.fixture.debugElement.query(By.directive(StockFormComponent)).componentInstance as StockFormComponent };
    };

    it('receives pieces once, with the expense, and loads again', () => {
      const { stock } = openStock();
      const slow = new Subject<any>();
      service.changeStock.and.returnValue(slow);
      stock.form.patchValue({ quantity: 24, totalCost: 1200, supplier: ' Shop ', method: 'UPI' });
      stock.save();
      stock.save();
      expect(service.changeStock).toHaveBeenCalledOnceWith({
        ProductId: 1, Date: toDay(new Date()), Kind: 'Received', Quantity: 24, Note: '', TotalCost: 1200, Supplier: 'Shop', ExpenseMethod: 'UPI'
      });
      slow.next(null);
      slow.complete();
      expect(service.getProducts).toHaveBeenCalledTimes(2);
      expect(service.getStockChanges).toHaveBeenCalledTimes(2);
      expect(stock.form.value.quantity).toBeNull();
    });

    it('adds no expense without a cost, or when it is not wanted', () => {
      const { stock } = openStock();
      stock.form.patchValue({ quantity: 5 });
      stock.save();
      expect(service.changeStock.calls.mostRecent().args[0].ExpenseMethod).toBeNull();
      stock.form.patchValue({ quantity: 5, totalCost: 300, method: '' });
      stock.save();
      const sent = service.changeStock.calls.mostRecent().args[0];
      expect([sent.TotalCost, sent.ExpenseMethod]).toEqual([300, null]);
    });

    it('cannot take more than there is, but can count any number', () => {
      const { stock, page, fixture } = openStock();
      stock.form.patchValue({ kind: 'Damaged or lost', quantity: 11, totalCost: -4 });
      stock.save();
      fixture.detectChanges();
      expect(page.textContent).toContain('Only 10 in stock');
      stock.form.patchValue({ quantity: 0 });
      stock.save();
      stock.form.patchValue({ quantity: 1.5 });
      stock.save();
      expect(service.changeStock).not.toHaveBeenCalled();
      stock.form.patchValue({ quantity: 10 });
      stock.save();
      expect(service.changeStock.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ Kind: 'Damaged or lost', Quantity: 10, TotalCost: null, ExpenseMethod: null }));
      stock.form.patchValue({ kind: 'Counted', quantity: 0 });
      stock.save();
      expect(service.changeStock.calls.mostRecent().args[0].Kind).toBe('Counted');
    });
  });

  describe('form', () => {
    it('adds a product', () => {
      const { component } = open(ProductFormComponent);
      component.save();
      expect(service.add).not.toHaveBeenCalled();
      component.form.patchValue({ name: ' Towel ', category: 'Accessories', price: 250, openingStock: 8, expiresOn: new Date(2027, 0, 5) });
      component.save();
      expect(service.add).toHaveBeenCalledOnceWith({
        ProductId: 0, Name: 'Towel', Category: 'Accessories', Code: '', Price: 250, Cost: null, LowStock: 5, ExpiresOn: '2027-01-05', Active: true, OpeningStock: 8
      });
      expect(navigate).toHaveBeenCalledWith(['/main/products', 9]);
    });

    it('refuses a name or code of another product', () => {
      const { component } = open(ProductFormComponent);
      component.form.patchValue({ name: ' WATER', code: 'c2' });
      expect(component.form.controls.name.hasError('known')).toBeTrue();
      expect(component.form.controls.code.getError('known')).toBe('Shaker');
    });

    it('changes a product, but not its stock', () => {
      const { component, page } = open(ProductFormComponent, 1);
      expect(page.querySelector('#openingStock')).toBeNull();
      expect(component.form.valid).toBeTrue();
      component.form.patchValue({ price: 120.5, active: false });
      component.save();
      expect(service.update.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ ProductId: 1, Name: 'Water', Price: 120.5, Active: false, OpeningStock: 0 }));
    });
  });
});

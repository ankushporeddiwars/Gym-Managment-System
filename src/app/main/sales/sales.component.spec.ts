import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { PackageService } from '../../../services/package/package.service';
import { ProductService } from '../../../services/products/product.service';
import { SaleService } from '../../../services/sales/sale.service';
import { IProduct } from '../../dataModels/models/IProduct';
import { ISale } from '../../dataModels/models/ISale';
import { IUsers } from '../../dataModels/models/IUser';
import { SaleCounterComponent } from './sale-counter/sale-counter.component';
import { SaleReceiptComponent } from './sale-receipt/sale-receipt.component';
import { SalesDayComponent } from './sales-day/sales-day.component';
import { SalesComponent } from './sales.component';

const today = toDay(new Date());
const product = (productId: number, name: string, extra: Partial<IProduct> = {}): IProduct => ({
  productId, name, category: 'Drinks', code: `C${productId}`, price: 100, cost: 60, stock: 3, lowStock: 1, expiresOn: null, active: true, ...extra
});
const products = [product(1, 'Water', { price: 20.5 }), product(2, 'Water big'), product(3, 'Empty', { stock: 0 }), product(4, 'Old Bar', { active: false })];
const sale = (saleId: number, extra: Partial<ISale> = {}): ISale => ({
  saleId, receiptNo: `S-${saleId}`, soldAt: `${today}T10:0${saleId}:00`, userId: null, memberName: '', items: [{ productId: 1, name: 'Water', quantity: 2, price: 60, cost: 10 }],
  discount: 20, amount: 100, method: 'Cash', cancelled: false, ...extra
});

describe('Sales', () => {
  let service: jasmine.SpyObj<SaleService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let stock: IProduct[];
  let answer: boolean;

  beforeEach(() => {
    stock = products;
    service = jasmine.createSpyObj('SaleService', ['getSales', 'getSale', 'add', 'cancel']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getSales.and.returnValue(of([sale(1), sale(2, { cancelled: true }), sale(3, { method: 'UPI', memberName: 'Asha Rao' })]));
    service.getSale.and.returnValue(of(sale(1)));
    service.add.and.returnValue(of(sale(5)));
    service.cancel.and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: SaleService, useValue: service },
        { provide: ProductService, useValue: { getProducts: () => of(stock) } },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of([]) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ saleId: '1' })) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
  });

  const open = <T>(type: new (...args: any[]) => T) => {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };

  it('keeps the basket while the sales are shown', () => {
    const { page, component, fixture } = open(SalesComponent);
    page.querySelector<HTMLElement>('.tiles button:enabled')!.click();
    component.part.set('Day');
    fixture.detectChanges();
    expect(page.querySelector('app-sales-day')).not.toBeNull();
    component.part.set('Sell');
    fixture.detectChanges();
    expect(page.querySelectorAll('.line').length).toBe(1);
  });

  describe('counter', () => {
    const scan = (component: SaleCounterComponent, text: string) => {
      component.type(text);
      component.pick();
    };

    it('takes products by code or name, up to the stock', () => {
      const { component, page, fixture } = open(SaleCounterComponent);
      expect(page.querySelectorAll('.tiles button').length).toBe(3);
      ['c1', 'big', 'C1', 'c1', 'c1'].forEach(text => scan(component, text));
      expect(component.lines().map(l => [l.product.name, l.quantity])).toEqual([['Water', 3], ['Water big', 1]]);
      expect(component.hint()).toContain('Only 3 of Water');
      expect(component.search()).toBe('');
      scan(component, 'water');
      expect(component.hint()).toContain('Choose the right product');
      scan(component, 'c3');
      expect(component.hint()).toContain('out of stock');
      scan(component, 'c4');
      expect(component.hint()).toContain('No product matches');
      fixture.detectChanges();
      expect(page.querySelector('.total')!.textContent).toContain('₹161.5');
    });

    it('saves a sale once, for a member and with a discount', () => {
      const { component, page, fixture } = open(SaleCounterComponent);
      scan(component, 'c1');
      scan(component, 'c1');
      component.setBuyer({ userId: 7, firstName: 'Asha', lastName: 'Rao' } as IUsers);
      component.form.patchValue({ discount: 1, received: 50 });
      expect(component.back()).toBe(10);
      const slow = new Subject<ISale>();
      service.add.and.returnValue(slow);
      component.save();
      component.save();
      expect(service.add).toHaveBeenCalledTimes(1);
      const sent = service.add.calls.mostRecent().args[0];
      expect(sent).toEqual(jasmine.objectContaining({
        UserId: 7, MemberName: 'Asha Rao', Items: [{ ProductId: 1, Name: 'Water', Quantity: 2, Price: 20.5 }], Discount: 1, Amount: 40, Method: 'Cash'
      }));
      expect(sent.SoldAt).toContain(today + 'T');
      slow.next(sale(5));
      slow.complete();
      fixture.detectChanges();
      expect(component.lines()).toEqual([]);
      expect(component.buyer()).toBeNull();
      expect(page.querySelector('.done')!.textContent).toContain('S-5');
    });

    it('refuses too much discount and too little cash', () => {
      const { component } = open(SaleCounterComponent);
      component.save();
      scan(component, 'c2');
      component.form.patchValue({ discount: 100 });
      component.save();
      component.form.patchValue({ discount: null, received: 99 });
      component.save();
      expect(service.add).not.toHaveBeenCalled();
      // The cash does not matter when the member pays in another way.
      component.form.patchValue({ method: 'UPI' });
      component.save();
      expect(service.add).toHaveBeenCalledTimes(1);
    });

    it('keeps the basket after an error, and shows the new stock', () => {
      const { component, page, fixture } = open(SaleCounterComponent);
      scan(component, 'c2');
      scan(component, 'c2');
      service.add.and.returnValue(throwError(() => new Error()));
      stock = [product(2, 'Water big', { stock: 1 })];
      component.save();
      fixture.detectChanges();
      expect(toastr.error).toHaveBeenCalled();
      expect(page.textContent).toContain('Only 1 left');
      component.save();
      expect(service.add).toHaveBeenCalledTimes(1);
      component.change(component.lines()[0].product, 1);
      component.save();
      expect(service.add).toHaveBeenCalledTimes(2);
    });
  });

  describe('day', () => {
    it('adds up the day without cancelled sales', () => {
      const { page } = open(SalesDayComponent);
      expect(service.getSales).toHaveBeenCalledOnceWith(today, today);
      expect(page.querySelector('dl')!.textContent).toContain('2 sales');
      expect(page.querySelector('dl')!.textContent).toContain('₹200');
      expect(page.querySelectorAll('tbody tr').length).toBe(3);
      expect(page.querySelectorAll('.btn-danger').length).toBe(2);
    });

    it('goes back, but not into the future', () => {
      const { component } = open(SalesDayComponent);
      component.move(1);
      expect(component.day()).toBe(today);
      component.move(-1);
      const before = toDay(addDays(new Date(), -1));
      expect(service.getSales.calls.mostRecent().args).toEqual([before, before]);
    });

    it('asks before it cancels a sale', () => {
      const { component } = open(SalesDayComponent);
      answer = false;
      component.cancel(sale(1));
      expect(service.cancel).not.toHaveBeenCalled();
      answer = true;
      component.cancel(sale(1));
      expect(service.cancel).toHaveBeenCalledOnceWith(1);
      expect(service.getSales).toHaveBeenCalledTimes(2);
    });
  });

  it('shows the receipt', () => {
    const { page } = open(SaleReceiptComponent);
    const text = page.textContent!;
    expect(text).toContain('Sales Receipt');
    expect(text).toContain('Water, 2 × ₹60.00');
    expect(text).toContain('₹120.00');
    expect(text).toContain('₹100.00');
  });

  it('says when a receipt does not exist', () => {
    service.getSale.and.returnValue(throwError(() => new Error()));
    expect(open(SaleReceiptComponent).page.textContent).toContain('could not be found');
  });
});

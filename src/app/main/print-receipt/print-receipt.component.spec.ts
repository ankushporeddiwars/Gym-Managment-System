import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PrintReceiptComponent } from './print-receipt.component';
import { PaymentService } from '../../../services/payment/payment.service';

const payment = {
  id: 5, receiptNo: 'R-0005', date: '2026-03-04T00:00:00', userId: 7, memberName: 'Asha Rao', purpose: 'Renewal',
  packageName: 'Gym (1 Month)', amount: 1000, method: 'UPI', balance: 250
} as any;

describe('PrintReceiptComponent', () => {
  let fixture: ComponentFixture<PrintReceiptComponent>;
  let service: jasmine.SpyObj<PaymentService>;

  const open = (paymentId?: string) => {
    TestBed.configureTestingModule({
      imports: [PrintReceiptComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap(paymentId ? { paymentId } : {})) } },
        { provide: PaymentService, useValue: service },
      ]
    });
    fixture = TestBed.createComponent(PrintReceiptComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    service = jasmine.createSpyObj('PaymentService', ['getPayments', 'getPayment']);
    service.getPayments.and.returnValue(of([payment]));
    service.getPayment.and.returnValue(of(payment));
  });

  it('shows and prints one receipt', () => {
    const page = open('5');
    expect(service.getPayment).toHaveBeenCalledWith(5);
    for (const text of ['R-0005', '04/03/2026', 'Asha Rao', 'Gym (1 Month)', '₹1,000.00', '₹250.00']) {
      expect(page.querySelector('.receipt')!.textContent).toContain(text);
    }
    const print = spyOn(window, 'print');
    page.querySelector<HTMLElement>('.buttons button')!.click();
    expect(print).toHaveBeenCalled();
  });

  it('says when a receipt is missing', () => {
    service.getPayment.and.returnValue(throwError(() => new Error('x')));
    expect(open('9').textContent).toContain('could not be found');
  });

  it('lists receipts when none is chosen', () => {
    open();
    expect(fixture.componentInstance.shown().length).toBe(1);
    fixture.componentInstance.search.set('nobody');
    expect(fixture.componentInstance.shown().length).toBe(0);
  });
});

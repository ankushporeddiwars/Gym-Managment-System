// TEMPORARY: answers API calls with sample data so pages can be built without the backend.
// Turn it off with `useMockApi: false` in src/config/api-endpoint-settings.ts.
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { isDevMode } from '@angular/core';
import { delay, of } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { IPayment } from '../dataModels/models/IPayment';
import { IPackage } from '../dataModels/models/IPackage';

const defaultUsers = [
  {
    userId: 1, firstName: 'Asha', lastName: 'Sample', contactNumber: 9000000001, height: 165, weight: 60,
    gender: 'F', address: '1 Test Street', city: 'Pune', email: 'asha@example.com',
    dateOfBirth: '1995-04-12', startDate: '2026-01-01', endDate: '2026-12-31',
    packageId: 3, remainingAmount: 0
  },
  {
    userId: 2, firstName: 'Ravi', lastName: 'Sample', contactNumber: 9000000002, height: 178, weight: 82,
    gender: 'M', address: '2 Test Street', city: 'Mumbai', email: 'ravi@example.com',
    dateOfBirth: '1990-09-30', startDate: '2026-09-01', endDate: '2026-11-30',
    packageId: 2, remainingAmount: 1500, remaingAmtPayDate: '2026-12-10'
  },
  {
    userId: 3, firstName: 'Meera', lastName: 'Sample', contactNumber: 9000000003, height: 160, weight: 55,
    gender: 'F', address: '3 Test Street', city: 'Nagpur', email: 'meera@example.com',
    dateOfBirth: '2000-01-20', startDate: '2026-10-01', endDate: '2027-09-30',
    packageId: 3, remainingAmount: 5000, remaingAmtPayDate: '2027-01-15'
  },
];

const defaultPackages: IPackage[] = [
  { id: 1, package: 'Gym', duration: 1, months: '1 Month', fee: 1000, isActive: 1 },
  { id: 2, package: 'Gym + Cardio', duration: 3, months: '3 Months', fee: 4000, isActive: 1 },
  { id: 3, package: 'Personal Training', duration: 12, months: '12 Months', fee: 15000, isActive: 1 },
];

const defaultPayments: IPayment[] = [
  {
    id: 1, receiptNo: 'R-0001', date: '2026-01-01', userId: 1, memberName: 'Asha Sample', purpose: 'Registration',
    packageName: 'Personal Training (12 Months)', amount: 15000, method: 'UPI', balance: 0
  },
  {
    id: 2, receiptNo: 'R-0002', date: '2026-09-01', userId: 2, memberName: 'Ravi Sample', purpose: 'Registration',
    packageName: 'Gym + Cardio (3 Months)', amount: 2500, method: 'Cash', balance: 1500
  },
  {
    id: 3, receiptNo: 'R-0003', date: '2026-10-01', userId: 3, memberName: 'Meera Sample', purpose: 'Registration',
    packageName: 'Personal Training (12 Months)', amount: 10000, method: 'Card', balance: 5000
  },
];

// Members, payments and packages are kept in the browser, so changes survive a reload.
// To start again from the defaults, delete "mock-users", "mock-payments" and "mock-packages" from localStorage.
const read = <T>(key: string, defaults: T[]): T[] => {
  const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  return saved ? JSON.parse(saved) : defaults;
};
const readPackages = () => read('mock-packages', defaultPackages);
const writePackages = (list: IPackage[]) => localStorage.setItem('mock-packages', JSON.stringify(list));
const readUsers = () => read<any>('mock-users', defaultUsers);
const readPayments = () => read('mock-payments', defaultPayments);
/** Adds a payment to the history. `user` is the member after the payment. */
const addPayment = (user: any, payment: Pick<IPayment, 'amount' | 'method' | 'purpose' | 'note'> & { date?: string }) => {
  if (payment.amount <= 0) {
    return null;
  }
  const list = readPayments();
  const id = Math.max(0, ...list.map(p => p.id)) + 1;
  const bought = readPackages().find(p => p.id === user.packageId);
  const now = new Date();
  const added: IPayment = {
    date: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString(),
    ...payment,
    id,
    receiptNo: 'R-' + String(id).padStart(4, '0'),
    userId: user.userId,
    memberName: `${user.firstName} ${user.lastName}`,
    packageName: bought ? `${bought.package} (${bought.months})` : '',
    balance: user.remainingAmount,
  };
  localStorage.setItem('mock-payments', JSON.stringify([...list, added]));
  return added;
};
/** The API is sent "FirstName" and answers with "firstName". */
const camelCase = (body: object) =>
  Object.fromEntries(Object.entries(body).map(([k, v]) => [k[0].toLowerCase() + k.slice(1), v]));

/**
 * Add a line here when a new page needs another endpoint. Key: "METHOD path", matched by its start.
 * `id` is the number at the end of the address, if there is one.
 */
const mocks: Record<string, (body: any, id: number) => unknown> = {
  'POST api/Authenticate/login': body => ({
    user: { userName: JSON.parse(body).Username }, token: 'mock-token', refresh_Token: 'mock-refresh-token'
  }),
  'GET api/ShowAllUsers': () => readUsers(),
  'GET api/UserRegistration/GetUserDropDowns': () =>
    readPackages().filter(p => p.isActive).map(p => ({ ...p, packageType: p.id })),
  'POST api/UserRegistration': body => {
    const list = readUsers();
    const added: any = { ...camelCase(body), userId: Math.max(0, ...list.map(u => u.userId)) + 1 };
    localStorage.setItem('mock-users', JSON.stringify([...list, added]));
    addPayment(added, { amount: body.Fees - body.RemainingAmount, method: body.PaymentMethod, purpose: 'Registration' });
    return added;
  },
  'GET api/UserRenewal': () => readUsers()[0],
  'POST api/UserRenewal': body => {
    const renewal = JSON.parse(JSON.stringify(body)); // dates become text, as on a real server
    const dayAfter = (day: string) => new Date(Date.parse(day.slice(0, 10)) + 86_400_000).toISOString().slice(0, 10);
    localStorage.setItem('mock-users', JSON.stringify(readUsers().map(u => u.userId !== renewal.UserId ? u : {
      ...u,
      packageId: renewal.PackageId,
      // Renewed without a gap: the membership simply runs longer, so it stays active until then.
      startDate: renewal.StartDate.slice(0, 10) === dayAfter(u.endDate) ? u.startDate : renewal.StartDate,
      endDate: renewal.EndDate,
      remainingAmount: renewal.RemainingAmount,
      remaingAmtPayDate: renewal.RemaingAmtPayDate,
    })));
    addPayment(readUsers().find(u => u.userId === renewal.UserId),
      { amount: renewal.PaidAmount, method: renewal.PaymentMethod, purpose: 'Renewal' });
    return renewal;
  },
  'GET api/Payment/': (_, id) => readPayments().find(p => p.id === id) ?? null,
  'GET api/Payment': () => readPayments(),
  'POST api/Payment': body => {
    const paid = JSON.parse(JSON.stringify(body));
    localStorage.setItem('mock-users', JSON.stringify(readUsers().map(u => u.userId !== paid.UserId ? u : {
      ...u, remainingAmount: u.remainingAmount - paid.Amount, remaingAmtPayDate: paid.RemaingAmtPayDate
    })));
    return addPayment(readUsers().find(u => u.userId === paid.UserId),
      { amount: paid.Amount, method: paid.Method, purpose: 'Pending Fees', note: paid.Note, date: paid.Date });
  },
  'GET api/Package': () => readPackages(),
  'POST api/Package': body => {
    const list = readPackages();
    const added = { ...body, id: Math.max(0, ...list.map(p => p.id)) + 1 };
    writePackages([...list, added]);
    return added;
  },
  'PUT api/Package/': (body, id) => {
    writePackages(readPackages().map(p => p.id === id ? body : p));
    return body;
  },
  'DELETE api/Package/': (_, id) => {
    writePackages(readPackages().filter(p => p.id !== id));
    return null;
  },
  'GET api/Master/GetAllMasters': () => ({ response: [] }),
};

/** Never active in a production build, even if the flag is left on. */
export const isMockApiOn = () => isDevMode() && environment.useMockApi;

export const MockApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isMockApiOn() || !request.url.startsWith(environment.endPointUrl)) {
    return next(request);
  }
  const call = `${request.method} ${request.url.slice(environment.endPointUrl.length)}`;
  const key = Object.keys(mocks).find(k => call.startsWith(k));
  if (!key) {
    console.warn(`[mock API] No sample data for "${call}", calling the real API.`);
    return next(request);
  }
  const id = Number(call.split('/').pop());
  return of(new HttpResponse({ status: 200, url: request.url, body: mocks[key](request.body, id) })).pipe(delay(200));
};

import { IAppUser, IMyAccess } from '../../app/dataModels/models/IAppUser';
import { allPages, blockedLinksCss, canOpen, homeOf, isLastAdmin, menuPageOf, pagesText, userNameProblem, visibleMenu } from './access-rules';

const me = (change: Partial<IMyAccess> = {}): IMyAccess => ({ userName: 'asha', name: 'Asha', isAdmin: false, pages: ['renewal', 'pendingFees'], hiddenPages: [], ...change });
const user = (appUserId: number, change: Partial<IAppUser> = {}): IAppUser => ({
  appUserId, userName: `user${appUserId}`, name: `User ${appUserId}`, staffId: null, isAdmin: false, pages: ['sales'], templateId: null, isActive: true, ...change
});

describe('access rules', () => {
  it('opens only the given pages, with what belongs to them', () => {
    expect(canOpen('/main/renewal/3?x=1', me())).toBeTrue();
    expect(canOpen('/main/payroll', me())).toBeFalse();
    expect(canOpen('/main/payroll/4', me())).toBeFalse();
    expect(canOpen('/main/masters/package', me())).toBeFalse();
    expect(canOpen('/main/masters/package', me({ pages: ['masters/package'] }))).toBeTrue();
    expect(canOpen('/main/no-such-page', me())).toBeTrue();
  });

  it('opens a single receipt for those who collect fees', () => {
    expect(canOpen('/main/printReceipt/8', me())).toBeTrue();
    expect(canOpen('/main/printReceipt', me())).toBeFalse();
    expect(canOpen('/main/printReceipt/8', me({ pages: ['sales'] }))).toBeFalse();
  });

  it('keeps users and roles for admins, even when it is ticked', () => {
    expect(canOpen('/main/userRoles', me({ pages: ['userRoles'] }))).toBeFalse();
    expect(canOpen('/main/userRoles', me({ isAdmin: true }))).toBeTrue();
    expect(allPages).not.toContain('userRoles');
  });

  it('hides switched off pages from everybody, but never the settings', () => {
    const admin = me({ isAdmin: true, hiddenPages: ['sales', 'setting', 'userRoles'] });
    expect(canOpen('/main/sales', admin)).toBeFalse();
    expect(canOpen('/main/setting', admin)).toBeTrue();
    expect(canOpen('/main/userRoles', admin)).toBeTrue();
  });

  it('shows a menu without empty groups and starts on its first page', () => {
    expect(visibleMenu(me()).map(item => [item.displayName, item.children?.length])).toEqual([['Members', 1], ['Billing', 1]]);
    expect(homeOf(me())).toBe('/main/renewal');
    expect(homeOf(me({ isAdmin: true }))).toBe('/main/dashboard');
    expect(homeOf(me({ pages: [] }))).toBeNull();
  });

  it('finds the menu page of an address', () => {
    expect(menuPageOf('/main/renewal/3?x=1')!.displayName).toBe('User Renewal');
    expect(menuPageOf('/main/pay')).toBeUndefined();
  });

  it('hides links to other pages', () => {
    const css = blockedLinksCss(me());
    expect(css).toContain('a[href="/main/payroll"]');
    expect(css).toContain('a[href^="/main/payroll/"]');
    expect(css).not.toContain('a[href="/main/renewal"]');
    expect(css).toContain('a[href="/main/printReceipt"]');
    expect(css).not.toContain('a[href^="/main/printReceipt/"]');
    expect(blockedLinksCss(me({ isAdmin: true }))).toBe('');
  });

  it('writes pages in words', () => {
    expect(pagesText(allPages)).toBe('All pages');
    expect(pagesText(['sales', 'products', 'payments'])).toBe('Payments, Store');
    expect(pagesText([])).toBe('No pages');
  });

  it('checks usernames', () => {
    expect(userNameProblem('USER1 ', [user(1)], 0)).toContain('taken');
    expect(userNameProblem('user1', [user(1)], 1)).toBeNull();
    expect(userNameProblem('a b c', [], 0)).toContain('without spaces');
  });

  it('knows the last admin', () => {
    const admin = user(1, { isAdmin: true });
    expect(isLastAdmin([admin, user(2, { isAdmin: true, isActive: false })], admin)).toBeTrue();
    expect(isLastAdmin([admin, user(2, { isAdmin: true })], admin)).toBeFalse();
  });
});

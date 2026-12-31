import { Component, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AccessService } from '../../../services/access/access.service';
import { AppUserService } from '../../../services/access/app-user.service';
import { GymService } from '../../../services/gym/gym.service';
import { LoginService } from '../../../services/login/login.service';
import { StaffService } from '../../../services/staff/staff.service';
import { AuthGuard } from '../../account/guards/guardWIthInterface';
import { IAccessTemplate, IAppUser, IMyAccess } from '../../dataModels/models/IAppUser';
import { MenuSettingsComponent } from '../settings/menu-settings/menu-settings.component';
import { UserFormComponent } from './user-form/user-form.component';
import { UserRolesComponent } from './user-roles.component';

@Component({ standalone: true, template: '' })
class EmptyComponent { }

const user = (appUserId: number, change: Partial<IAppUser> = {}): IAppUser => ({
  appUserId, userName: `user${appUserId}`, name: `User ${appUserId}`, staffId: null, isAdmin: false, pages: ['sales'], templateId: null, isActive: true, ...change
});
const users = [user(1, { userName: 'admin', isAdmin: true }), user(2, { templateId: 5, staffId: 8 }), user(3, { isAdmin: true })];
const templates: IAccessTemplate[] = [{ templateId: 5, name: 'Store', pages: ['products', 'sales'] }];
const staff = [
  { staffId: 7, name: 'Nisha', role: 'Front desk', joinedOn: '2020-01-01', leftOn: null },
  { staffId: 8, name: 'Vikas', role: 'Front desk', joinedOn: '2020-01-01', leftOn: '2021-01-01' },
];

describe('Users and roles', () => {
  let service: jasmine.SpyObj<AppUserService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let me: IMyAccess;
  let token: string;
  let answer: boolean;

  beforeEach(() => {
    me = { userName: 'admin', name: 'Owner', isAdmin: true, pages: [], hiddenPages: [] };
    token = 't';
    answer = true;
    service = jasmine.createSpyObj('AppUserService', ['getMyAccess', 'getUsers', 'saveUser', 'deleteUser', 'getTemplates', 'saveTemplate', 'deleteTemplate', 'saveHiddenPages']);
    service.getMyAccess.and.callFake(() => of(me));
    service.getUsers.and.returnValue(of(users));
    service.getTemplates.and.returnValue(of(templates));
    service.saveTemplate.and.returnValue(of({ templateId: 9, name: '', pages: [] }));
    [service.saveUser, service.deleteUser, service.deleteTemplate, service.saveHiddenPages].forEach(spy => (spy as jasmine.Spy).and.returnValue(of(null)));
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'info']);
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([
          { path: 'login', component: EmptyComponent },
          { path: 'main', canActivateChild: [AuthGuard], children: [{ path: '**', component: EmptyComponent }] }
        ]),
        { provide: AppUserService, useValue: service },
        { provide: StaffService, useValue: { getStaff: () => of(staff) } },
        { provide: GymService, useValue: { load: () => of(null) } },
        { provide: LoginService, useValue: { getCookieValue: () => token } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
    TestBed.overrideProvider(MatDialog, { useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } });
    TestBed.inject(AccessService).load().subscribe();
  });

  const open = <T>(type: Type<T>, inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(type);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };
  const openForm = (change: Partial<IAppUser> = {}) => open(UserFormComponent, { user: user(0, { userName: '', name: '', pages: [], ...change }), users, templates, staff });
  const savedUser = () => service.saveUser.calls.mostRecent().args[0];

  it('lists admins first, marks yourself and those who left', () => {
    const { component, page } = open(UserRolesComponent);
    expect(component.rows().map(row => row.user.appUserId)).toEqual([1, 3, 2]);
    expect(component.rows().map(row => row.isMe)).toEqual([true, false, false]);
    expect(page.textContent).toContain('Left the gym, can still sign in');
    expect(component.employed().map(s => s.staffId)).toEqual([7]);
  });

  it('never locks out yourself or the last admin', () => {
    const { component } = open(UserRolesComponent);
    expect(component.isLocked(users[0])).toBeTrue();
    expect(component.isLocked(users[2])).toBeFalse();
    expect(component.isLocked(users[1])).toBeFalse();
    component.users.set([users[1], users[2]]);
    expect(component.isLocked(users[2])).toBeTrue();
  });

  it('switches a user off, and deletes only after a question', () => {
    const { component } = open(UserRolesComponent);
    component.turn(users[1]);
    expect(savedUser()).toEqual(jasmine.objectContaining({ AppUserId: 2, IsActive: false, Password: null }));
    answer = false;
    component.removeUser(users[1]);
    expect(service.deleteUser).not.toHaveBeenCalled();
    answer = true;
    component.removeUser(users[1]);
    expect(service.deleteUser).toHaveBeenCalledOnceWith(2);
  });

  it('starts a new user from a template', () => {
    const { component } = open(UserRolesComponent);
    component.show('Templates');
    component.addUser(templates[0]);
    expect(component.part()).toBe('Users');
    expect(component.editingUser()).toEqual(jasmine.objectContaining({ appUserId: 0, templateId: 5, pages: ['products', 'sales'] }));
  });

  it('creates a user with the pages of a template', () => {
    const { component } = openForm();
    component.chooseStaff(7);
    component.set({ userName: 'nisha' });
    component.pick(templates[0]);
    component.save();
    expect(service.saveUser).not.toHaveBeenCalled();
    component.password.set('x'.repeat(8));
    component.save();
    expect(savedUser()).toEqual({
      AppUserId: 0, UserName: 'nisha', Name: 'Nisha', StaffId: 7, IsAdmin: false, Pages: ['products', 'sales'], TemplateId: 5, IsActive: true, Password: 'x'.repeat(8)
    });
    expect(service.saveTemplate).not.toHaveBeenCalled();
  });

  it('needs at least one page, unless it is an admin', () => {
    const { component } = openForm({ name: 'New', userName: 'new.one' });
    component.password.set('x'.repeat(8));
    expect(component.isValid()).toBeFalse();
    component.set({ isAdmin: true });
    expect(component.isValid()).toBeTrue();
  });

  it('saves the ticked pages as a template too', () => {
    const { component, fixture, page } = openForm({ name: 'New', userName: 'new.one' });
    component.password.set('x'.repeat(8));
    page.querySelectorAll<HTMLInputElement>('app-page-picker .whole input')[1].click();
    fixture.detectChanges();
    expect(component.value().pages).toContain('registration');
    component.newTemplate.set('store');
    expect(component.templateProblem()).toContain('already');
    component.newTemplate.set('Members only');
    component.save();
    expect(service.saveTemplate.calls.mostRecent().args[0]).toEqual({ TemplateId: 0, Name: 'Members only', Pages: component.value().pages, UpdateUsers: false });
    expect(savedUser().TemplateId).toBe(9);
  });

  it('keeps the old password when none is typed', () => {
    const { component } = openForm(users[1]);
    component.save();
    expect(savedUser().Password).toBeNull();
  });

  it('switches pages off for the whole gym, but not the settings', () => {
    const { component, page } = open(MenuSettingsComponent);
    const buttons = Array.from(page.querySelectorAll('button'));
    buttons.find(b => b.textContent === 'Untick all')!.click();
    expect(component.shown()).toEqual(['setting']);
    me = { ...me, hiddenPages: ['sales'] };
    component.save();
    expect(service.saveHiddenPages.calls.mostRecent().args[0]).not.toContain('setting');
    expect(component.shown()).not.toContain('sales');
    expect(component.shown()).toContain('products');
  });

  describe('opening pages', () => {
    const go = async (url: string) => {
      await TestBed.inject(Router).navigateByUrl(url);
      return TestBed.inject(Router).url;
    };
    const signInAs = (change: Partial<IMyAccess>) => {
      me = { ...me, isAdmin: false, pages: ['sales'], ...change };
      TestBed.inject(AccessService).clear();
    };

    it('lets a user into their pages only', async () => {
      signInAs({});
      expect(await go('/main/sales/4')).toBe('/main/sales/4');
      expect(await go('/main/payroll')).toBe('/main/sales');
      expect(toastr.error).toHaveBeenCalledOnceWith('You do not have access to Payroll');
    });

    it('starts on the first own page without a message', async () => {
      signInAs({});
      expect(await go('/main/dashboard')).toBe('/main/sales');
      expect(toastr.error).not.toHaveBeenCalled();
    });

    it('goes to the login without a token, without pages, or when access is unknown', async () => {
      token = '';
      expect(await go('/main/sales')).toBe('/login');
      token = 't';
      signInAs({ pages: [] });
      expect(await go('/main/sales')).toBe('/login');
      signInAs({});
      service.getMyAccess.and.returnValue(throwError(() => new Error()));
      expect(await go('/main/sales')).toBe('/login');
    });
  });
});

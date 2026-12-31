import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuListItemComponent } from './menu-list-item.component';
import { menuItems } from '../../../../config/menu-items';

describe('MenuListItemComponent', () => {
  let fixture: ComponentFixture<MenuListItemComponent>;
  const open = (name: string): HTMLElement => {
    TestBed.configureTestingModule({ imports: [MenuListItemComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(MenuListItemComponent);
    fixture.componentRef.setInput('item', menuItems.find(item => item.displayName === name)!);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('links to a page', () => {
    expect(open('Dashboard').querySelector('a')!.getAttribute('href')).toBe('/main/dashboard');
  });

  it('keeps the pages of a folded group out of reach of the keyboard', () => {
    const menu = open('Members');
    expect(menu.querySelector('.fold')!.hasAttribute('inert')).toBeTrue();
    fixture.componentRef.setInput('expanded', true);
    fixture.detectChanges();
    expect(menu.querySelector('.fold')!.hasAttribute('inert')).toBeFalse();
    expect(menu.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
    expect(menu.querySelectorAll('.fold a').length).toBe(5);
  });

  it('marks pages that are not built yet', () => {
    const menu = open('Store');
    // Not the real marks, because those disappear when the pages are built.
    const store = fixture.componentInstance.item();
    fixture.componentRef.setInput('item', { ...store, children: store.children!.map((page, i) => ({ ...page, soon: i === 1 })) });
    fixture.detectChanges();
    const links = menu.querySelectorAll('.fold a');
    expect(links[0].querySelector('small')).toBeNull();
    expect(links[1].querySelector('small')).not.toBeNull();
  });
});

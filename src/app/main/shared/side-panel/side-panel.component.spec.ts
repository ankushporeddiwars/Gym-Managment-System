import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { menuPageOf, SidePanelComponent } from './side-panel.component';

@Component({ standalone: true, template: '' })
class EmptyComponent { }

describe('SidePanelComponent', () => {
  let fixture: ComponentFixture<SidePanelComponent>;
  let page: HTMLElement;
  let router: Router;
  const unfolded = () => Array.from(page.querySelectorAll('[aria-expanded=true]')).map(e => e.textContent!.trim());
  const group = (name: string) => Array.from(page.querySelectorAll('button')).find(b => b.textContent!.includes(name))!;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SidePanelComponent],
      providers: [provideRouter([{ path: '**', component: EmptyComponent }])]
    });
    router = TestBed.inject(Router);
    await router.navigateByUrl('/main/renewal/3');
    fixture = TestBed.createComponent(SidePanelComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('finds the menu page of an address', () => {
    expect(menuPageOf('/main/renewal/3?x=1')!.displayName).toBe('User Renewal');
    expect(menuPageOf('/main/pay')).toBeUndefined();
  });

  it('unfolds the group of the open page, and only one group at a time', async () => {
    expect(unfolded()).toEqual(['Members']);
    group('Billing').click();
    fixture.detectChanges();
    expect(unfolded()).toEqual(['Billing']);
    await router.navigateByUrl('/main/masters/package');
    fixture.detectChanges();
    expect(unfolded()).toEqual(['Master']);
  });

  it('opens a rail under the pointer', () => {
    fixture.componentRef.setInput('rail', true);
    fixture.detectChanges();
    expect(page.classList).toContain('rail');
    page.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(page.classList).not.toContain('rail');
    expect(page.classList).toContain('floating');
    page.dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    expect(page.classList).toContain('rail');
  });

  it('finds pages by name and opens the first with Enter', () => {
    const box = page.querySelector('input')!;
    box.value = 'pend';
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(Array.from(page.querySelectorAll('.hit')).map(e => e.getAttribute('href'))).toEqual(['/main/pendingFees']);
    const go = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(go).toHaveBeenCalledWith('/main/pendingFees');
  });
});

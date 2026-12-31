import { TestBed } from '@angular/core/testing';
import { IPublicGym } from '../../app/dataModels/models/IGym';
import { citiesOf, gymBusiness, isPrivatePath, shortText, sitemap } from './seo-rules';
import { SeoService } from './seo.service';
import { SERVER_STATUS } from './server-status';

const site = 'https://x.example';
const gym: IPublicGym = {
  code: 'iron', name: 'Iron', headline: 'Lift', about: '', logo: 'data:image/png;base64,AA', cover: '/assets/a.jpg', photos: [{ url: 'data:image/jpeg;base64,AA', caption: '' }],
  features: ['Yoga'], address: '', city: 'Pune', phone: '900', email: '', instagram: '', facebook: 'https://facebook.com/iron', hours: [], theme: 'blue', showPrices: true,
  isPublished: true, packages: []
};

describe('seo rules', () => {
  it('counts a city once', () => {
    expect(citiesOf([{ city: 'Pune' }, { city: ' pune ' }, { city: 'Navi Mumbai' }, { city: '' }])).toEqual([
      { slug: 'navi-mumbai', name: 'Navi Mumbai', count: 1 }, { slug: 'pune', name: 'Pune', count: 2 }]);
  });

  it('cuts long texts between words', () => {
    expect(shortText('a\n\n b')).toBe('a b');
    const cut = shortText('word '.repeat(60));
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut).toMatch(/word…$/);
  });

  it('describes the gym without empty details or pictures that have no address', () => {
    const business: any = gymBusiness(gym, site);
    expect(business).toEqual(jasmine.objectContaining({
      '@type': 'HealthClub', url: `${site}/gym/iron`, description: 'Iron in Pune. Lift Yoga.', image: [`${site}/assets/a.jpg`], sameAs: ['https://facebook.com/iron'],
      address: { '@type': 'PostalAddress', addressLocality: 'Pune' }
    }));
    expect(Object.keys(business)).not.toContain('email');
    expect(Object.keys(business)).not.toContain('logo');
  });

  it('lists the first page, cities and gyms in the sitemap', () => {
    const text = sitemap([{ code: 'iron', city: 'A & B' }], site);
    expect(text.match(/<loc>[^<]*/g)).toEqual([`<loc>${site}/`, `<loc>${site}/gyms/a-%26-b`, `<loc>${site}/gym/iron`]);
  });

  it('knows the private pages', () => {
    ['/login', '/main/dashboard', '/clients', '/gym/iron/login'].forEach(path => expect(isPrivatePath(path)).withContext(path).toBeTrue());
    ['/', '/gym/iron', '/gyms/pune', '/gym/login', '/mainstreet'].forEach(path => expect(isPrivatePath(path)).withContext(path).toBeFalse());
  });
});

describe('SeoService', () => {
  const status = jasmine.createSpy();
  const content = (key: string) => document.head.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.getAttribute('content');
  let seo: SeoService;

  beforeEach(() => {
    status.calls.reset();
    TestBed.configureTestingModule({ providers: [{ provide: SERVER_STATUS, useValue: status }] });
    seo = TestBed.inject(SeoService);
  });
  afterEach(() => {
    seo.set({ title: '' });
    document.head.querySelector('meta[name=robots]')?.remove();
  });

  it('describes a public page, and leaves nothing of it on a private one', () => {
    seo.set({ title: 'Iron', description: 'A gym', path: '/gym/iron', picture: 'https://x.example/a.jpg', data: { name: '</script><b>' } });
    seo.set({ title: 'Iron', description: 'A gym', path: '/gym/iron', picture: 'https://x.example/a.jpg', data: { name: '</script><b>' } });
    expect(document.querySelectorAll('link[rel=canonical]').length).toBe(1);
    expect(document.querySelector('link[rel=canonical]')!.getAttribute('href')).toBe(`${seo.site}/gym/iron`);
    expect(document.getElementById('page-data')!.textContent).not.toContain('<');
    expect(JSON.parse(document.getElementById('page-data')!.textContent!).name).toBe('</script><b>');
    expect(content('og:image')).toBe('https://x.example/a.jpg');
    expect(content('robots')).toBeUndefined();
    seo.set({ title: 'Login' });
    expect(document.querySelector('link[rel=canonical]')).toBeNull();
    expect(document.getElementById('page-data')).toBeNull();
    expect(content('description')).toBeUndefined();
    expect(content('og:title')).toBeUndefined();
    expect(content('robots')).toBe('noindex');
    expect(status).not.toHaveBeenCalled();
  });

  it('tells the server when a page is missing', () => {
    seo.fail(404, 'Not found');
    expect(status).toHaveBeenCalledOnceWith(404);
    expect(content('robots')).toBe('noindex');
  });
});

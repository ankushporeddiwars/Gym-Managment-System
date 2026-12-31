import { IGymProfile } from '../../app/dataModels/models/IGym';
import { gymProblems, mapLink, pascalCaseAll } from './gym-page';

const gym = (change: Partial<IGymProfile> = {}): IGymProfile => ({
  code: 'iron-temple', name: 'Iron Temple', headline: '', about: '', logo: '', cover: '', photos: [], features: [], address: '1 Main Road', city: 'Pune',
  phone: '+91 90000 00000', email: '', instagram: '', facebook: '', hours: [], theme: 'orange', showPrices: true, isPublished: true, ...change
});

describe('gym page rules', () => {
  it('accepts a complete page', () => expect(gymProblems(gym())).toEqual({}));

  it('needs a city and a way to get in touch before it is shown', () => {
    expect(Object.keys(gymProblems(gym({ city: '', phone: '' })))).toEqual(['city', 'phone']);
    expect(gymProblems(gym({ city: '', phone: '', isPublished: false }))).toEqual({});
    expect(gymProblems(gym({ phone: '', email: 'a@b.co' }))).toEqual({});
  });

  it('refuses wrong phone numbers, emails and links', () => {
    const problems = gymProblems(gym({ phone: 'call me', email: 'nobody', instagram: 'javascript:alert(1)', facebook: 'facebook.com/x' }));
    expect(Object.keys(problems).sort()).toEqual(['email', 'facebook', 'instagram', 'phone']);
    expect(gymProblems(gym({ instagram: 'https://instagram.com/iron' }))).toEqual({});
  });

  it('opens the address on a map', () => {
    expect(mapLink(gym())).toContain(encodeURIComponent('Iron Temple, 1 Main Road, Pune'));
  });

  it('writes names for the API, also inside of lists', () => {
    expect(pascalCaseAll({ photos: [{ url: 'a' }], features: ['x'] })).toEqual({ Photos: [{ Url: 'a' }], Features: ['x'] });
  });
});

import { IGymCard, IPublicGym } from '../../app/dataModels/models/IGym';

/** "Navi Mumbai" → "navi-mumbai", for the address of a city page. */
export const citySlug = (city: string): string => city.trim().toLowerCase().replace(/[\s/]+/g, '-');

/** Every city once, by name. Different spellings of capitals count as one. */
export function citiesOf(gyms: Pick<IGymCard, 'city'>[]): { slug: string; name: string; count: number }[] {
  const cities = new Map<string, { slug: string; name: string; count: number }>();
  for (const { city } of gyms) {
    const slug = citySlug(city);
    if (slug) {
      const known = cities.get(slug) ?? { slug, name: city.trim(), count: 0 };
      cities.set(slug, { ...known, count: known.count + 1 });
    }
  }
  return [...cities.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** One line of at most 160 letters, cut between words. */
export function shortText(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length <= 160 ? line : `${line.slice(0, 158).replace(/\s+\S*$/, '')}…`;
}

/** For Google and for the preview in WhatsApp. Pictures kept as text ("data:") have no address and are left out. */
export const pictureLink = (picture: string, site: string): string | null =>
  /^https?:\/\//.test(picture) ? picture : picture.startsWith('/') ? site + picture : null;

export const gymDescription = (gym: IPublicGym): string => shortText(gym.about || [
  `${gym.name}${gym.city && ` in ${gym.city}`}.`, gym.headline, gym.features.length ? `${gym.features.slice(0, 5).join(', ')}.` : ''
].filter(Boolean).join(' '));

/** The gym as a business, in the words of schema.org. Empty details are left out. */
export function gymBusiness(gym: IPublicGym, site: string): object {
  const images = [gym.cover, ...gym.photos.map(photo => photo.url)].map(picture => pictureLink(picture, site)).filter(Boolean);
  const business: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'HealthClub',
    '@id': `${site}/gym/${gym.code}`,
    url: `${site}/gym/${gym.code}`,
    name: gym.name,
    description: gymDescription(gym),
    telephone: gym.phone,
    email: gym.email,
    address: { '@type': 'PostalAddress', ...(gym.address && { streetAddress: gym.address }), ...(gym.city && { addressLocality: gym.city }) },
    logo: pictureLink(gym.logo, site),
    image: [...new Set(images)],
    sameAs: [gym.instagram, gym.facebook].filter(Boolean),
    amenityFeature: gym.features.map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
  };
  return Object.fromEntries(Object.entries(business).filter(([, value]) => value && !(Array.isArray(value) && !value.length)));
}

const xml = (text: string) => text.replace(/[<>&'"]/g, c => `&#${c.charCodeAt(0)};`);

/** All addresses that may be found in Google. */
export function sitemap(gyms: Pick<IGymCard, 'code' | 'city'>[], site: string): string {
  const paths = ['/', ...citiesOf(gyms).map(city => `/gyms/${encodeURIComponent(city.slug)}`), ...gyms.map(gym => `/gym/${encodeURIComponent(gym.code)}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    paths.map(path => `  <url><loc>${xml(site + path)}</loc></url>`).join('\n')}\n</urlset>\n`;
}

/** Login, the pages behind it and those of the seller. */
export const isPrivatePath = (path: string): boolean => /^\/(login|main|clients|gym\/[^/]+\/login)(\/|$)/i.test(path);

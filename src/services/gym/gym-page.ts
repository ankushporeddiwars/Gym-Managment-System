import { IGymProfile } from '../../app/dataModels/models/IGym';

export const commonFeatures = ['Cardio machines', 'Free weights', 'Strength machines', 'Personal training', 'Group classes', 'Yoga', 'Zumba',
  'Steam room', 'Lockers', 'Showers', 'Parking', 'Air conditioning', 'Women only hours', 'Diet advice', 'Cafe', 'Drinking water'];

/** The API is sent "Name" and answers with "name". */
export const pascalCaseAll = (value: any): any => Array.isArray(value) ? value.map(pascalCaseAll)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), pascalCaseAll(v)])) : value;

/** " Iron-Temple " → "iron-temple" */
export const cleanCode = (code: string): string => code.trim().toLowerCase();

export const placeOf = (gym: Pick<IGymProfile, 'address' | 'city'>): string => [gym.address, gym.city].filter(part => part.trim()).join(', ');

/** Opens the address in Google Maps. */
export const mapLink = (gym: Pick<IGymProfile, 'name' | 'address' | 'city'>): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${gym.name}, ${placeOf(gym)}`)}`;

const isLink = (text: string) => !text.trim() || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(text.trim());

/** What has to be corrected before the page can be saved, by field. */
export function gymProblems(gym: IGymProfile): Partial<Record<keyof IGymProfile, string>> {
  const problems: Partial<Record<keyof IGymProfile, string>> = {};
  if (!gym.name.trim()) {
    problems.name = 'Enter the name of the gym.';
  }
  if (gym.phone.trim() && !/^\+?[\d\s-]{7,20}$/.test(gym.phone.trim())) {
    problems.phone = 'Use only digits, spaces and a + at the start.';
  }
  if (gym.email.trim() && !/^\S+@\S+\.\S+$/.test(gym.email.trim())) {
    problems.email = 'Enter an email address like name@example.com.';
  }
  if (!isLink(gym.instagram)) {
    problems.instagram = 'Paste the whole link, starting with https://';
  }
  if (!isLink(gym.facebook)) {
    problems.facebook = 'Paste the whole link, starting with https://';
  }
  if (gym.isPublished && !gym.city.trim()) {
    problems.city = 'Visitors search by city. Enter one to show the page.';
  }
  if (gym.isPublished && !gym.phone.trim() && !gym.email.trim()) {
    problems.phone = 'Enter a phone number or an email address to show the page.';
  }
  return problems;
}

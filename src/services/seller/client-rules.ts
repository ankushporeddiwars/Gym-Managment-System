import { IClient } from '../../app/dataModels/models/IClient';
import { userNameProblem } from '../access/access-rules';

/** "Fit & Fine Gym, Pune" → "fit-fine-gym-pune", with a number when it is taken. */
export function suggestCode(name: string, taken: string[]): string {
  const code = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 26).replace(/^-|-$/g, '');
  let free = code;
  for (let i = 2; code && taken.includes(free); i++) {
    free = `${code}-${i}`;
  }
  return free;
}

export const isOverdue = (client: IClient, today: string): boolean => client.isActive && !!client.paidUntil && client.paidUntil < today;

export type ClientProblems = Partial<Record<keyof IClient | 'password', string>>;

export function clientProblems(client: IClient, password: string, isNew: boolean, taken: string[]): ClientProblems {
  const problems: ClientProblems = {};
  if (!client.name.trim()) {
    problems.name = 'Enter the name of the gym.';
  }
  if (isNew && !/^(?=.{3,30}$)[a-z0-9]+(-[a-z0-9]+)*$/.test(client.code)) {
    problems.code = 'Use 3 to 30 small letters or numbers, with - between words.';
  } else if (isNew && taken.includes(client.code)) {
    problems.code = 'Another client has this code.';
  }
  if (client.phone.trim() && !/^\+?[\d\s-]{7,20}$/.test(client.phone.trim())) {
    problems.phone = 'Use only digits, spaces and a + at the start.';
  }
  if (client.email.trim() && !/^\S+@\S+\.\S+$/.test(client.email.trim())) {
    problems.email = 'Enter an email address like name@example.com.';
  }
  const userName = isNew ? userNameProblem(client.adminUserName, [], 0) : null;
  if (userName) {
    problems.adminUserName = userName;
  }
  if ((isNew || password) && password.length < 8) {
    problems.password = 'Use at least 8 characters.';
  }
  return problems;
}

/** Easy to read out: without letters and numbers that look alike. */
export function newPassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const picked: string[] = [];
  while (picked.length < 12) {
    // Bytes above the last full round are left out, or some letters would come up more often.
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < 256 - 256 % letters.length) {
      picked.push(letters[byte % letters.length]);
    }
  }
  return picked.join('');
}

/** What the client needs to start. */
export const welcomeText = (client: Pick<IClient, 'name' | 'code' | 'adminUserName'>, password: string, site: string): string => [
  `${client.name} is ready.`, `Login: ${site}/gym/${client.code}/login`, `Username: ${client.adminUserName}`, `Password: ${password}`,
  'Please change the password after the first login, in Settings, Users & Roles.', `Your public page: ${site}/gym/${client.code} (switch it on in Settings, Gym Website)`
].join('\n');

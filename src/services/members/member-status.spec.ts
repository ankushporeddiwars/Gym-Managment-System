import { IUsers } from '../../app/dataModels/models/IUser';
import { matchesText, memberStatus } from './member-status';

describe('memberStatus', () => {
  const now = new Date(2026, 5, 10, 23, 30);
  const status = (startDate: string, endDate: string) => memberStatus({ startDate, endDate } as IUsers, now);

  it('counts the last day as a member day', () => {
    expect(status('2026-01-01', '2026-06-09T00:00:00')).toBe('Expired');
    expect(status('2026-01-01', '2026-06-10T00:00:00.000Z')).toBe('Expiring soon');
  });

  it('warns seven days ahead', () => {
    expect(status('2026-01-01', '2026-06-17')).toBe('Expiring soon');
    expect(status('2026-01-01', '2026-06-18')).toBe('Active');
  });

  it('knows memberships that start later', () => {
    expect(status('2026-06-11', '2026-07-10')).toBe('Not started');
    expect(status('2026-06-10', '2026-07-09')).toBe('Active');
  });
});

describe('matchesText', () => {
  const asha = { userId: 1, firstName: 'Asha', lastName: 'Rao', contactNumber: 9000000001, email: 'a@example.com', city: 'Pune' } as IUsers;

  it('needs every word, in any order', () => {
    expect(matchesText(asha, 'rao ASHA')).toBeTrue();
    expect(matchesText(asha, '90000')).toBeTrue();
    expect(matchesText(asha, 'asha mumbai')).toBeFalse();
  });
});

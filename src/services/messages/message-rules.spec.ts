import { ICampaign, IMessage } from '../../app/dataModels/models/IMessage';
import { IUsers } from '../../app/dataModels/models/IUser';
import { dueMessages, eventMessage, fillText, hasBirthday, messageLink, nextBirthdays, nextDay, startSettings, textMessageParts, unknownWords, updateMessages } from './message-rules';

const member = (userId: number, change: Partial<IUsers> = {}) => ({
  userId, firstName: 'Asha', lastName: 'Rao', contactNumber: 9000000001, dateOfBirth: '1990-03-05T00:00:00', packageId: 1,
  startDate: '2026-01-01', endDate: '2026-12-31T00:00:00', remainingAmount: 0, messagesOk: true, ...change
}) as IUsers;
const packages = [{ id: 1, package: 'Gym', duration: 12, months: '12 Months', fee: 9000, isActive: 1 }];
const due = (members: IUsers[], day: string, campaigns: ICampaign[] = [], settings = startSettings()) => dueMessages(members, packages, settings, campaigns, day);
const kinds = (members: IUsers[], day: string) => due(members, day).map(m => m.kind);
const campaign = (change: Partial<ICampaign> = {}): ICampaign => ({
  campaignId: 7, kind: 'Festival', title: 'Diwali', text: 'Hi {name}, happy {title}!', channel: 'WhatsApp', audiences: ['Active members'], sendOn: '2026-11-08', yearly: false, isOn: true, ...change
});

describe('message rules', () => {
  it('fills in words and finds mistakes', () => {
    expect(fillText('Hi { Name }, {nmae}', { name: 'Asha' })).toBe('Hi Asha, {nmae}');
    expect(unknownWords('{name} {nmae} {receipt}', ['name'])).toEqual(['{nmae}', '{receipt}']);
  });

  it('reminds of a renewal on the chosen days only', () => {
    expect(kinds([member(1)], '2026-12-24')).toEqual(['Renewal due']);
    expect(kinds([member(1)], '2026-12-25')).toEqual([]);
    expect(kinds([member(1)], '2026-12-31')).toEqual(['Renewal due']);
    expect(kinds([member(1)], '2027-01-07')).toEqual(['Membership ended']);
    expect(due([member(1)], '2026-12-31')[0].text).toContain('Gym (12 Months) membership at Explore Gym ends on 31/12/2026');
  });

  it('leaves out members who did not agree or cancelled', () => {
    expect(kinds([member(1, { messagesOk: false }), member(2, { messagesOk: undefined }), member(3, { cancelledOn: '2026-12-01' })], '2026-12-31')).toEqual([]);
  });

  it('reminds of fees only while they are owed', () => {
    const owing = member(1, { remainingAmount: 1500, remaingAmtPayDate: '2026-06-10T00:00:00' });
    expect(due([owing], '2026-06-09')[0].text).toContain('₹1,500');
    expect(kinds([owing], '2026-06-13')).toEqual(['Fees due']);
    expect(kinds([{ ...owing, remainingAmount: 0 }], '2026-06-13')).toEqual([]);
  });

  it('wishes current members a happy birthday', () => {
    expect(kinds([member(1), member(2, { endDate: '2026-02-01' })], '2026-03-05')).toEqual(['Birthday']);
    const leap = { dateOfBirth: '2000-02-29' };
    expect(hasBirthday(leap, '2027-02-28')).toBeTrue();
    expect(hasBirthday(leap, '2028-02-28')).toBeFalse();
    expect(hasBirthday(leap, '2028-02-29')).toBeTrue();
    expect(nextBirthdays([member(1)], 5, new Date(2026, 2, 1)).map(b => b.day)).toEqual(['2026-03-05']);
    expect(nextBirthdays([member(1)], 3, new Date(2026, 2, 1))).toEqual([]);
  });

  it('sends nothing that is switched off', () => {
    const settings = startSettings();
    settings.rules.forEach(r => r.isOn = false);
    expect(due([member(1)], '2026-12-31', [campaign({ isOn: false, sendOn: '2026-12-31' })], settings)).toEqual([]);
    expect(eventMessage('Welcome', member(1), null, packages, settings, '2026-12-31')).toBeNull();
  });

  it('sends a festival wish on its day, every year when chosen', () => {
    expect(due([member(1)], '2026-11-08', [campaign()])[0].text).toBe('Hi Asha, happy Diwali!');
    expect(due([member(1)], '2025-11-08', [campaign()])).toEqual([]);
    expect(due([member(1, { startDate: '2025-01-01' })], '2025-11-08', [campaign({ yearly: true })]).length).toBe(1);
    expect(nextDay(campaign(), '2026-11-09')).toBeNull();
    expect(nextDay(campaign({ yearly: true }), '2026-11-09')).toBe('2027-11-08');
  });

  it('sends to active members, inactive members or both', () => {
    const list = [member(1), member(2, { endDate: '2026-02-01' }), member(3, { cancelledOn: '2026-05-01' })];
    const reached = (audiences: ICampaign['audiences']) => due(list, '2026-11-08', [campaign({ audiences })]).map(m => m.userId);
    expect(reached(['Active members'])).toEqual([1]);
    expect(reached(['Inactive members'])).toEqual([2, 3]);
    expect(reached(['Active members', 'Inactive members'])).toEqual([1, 2, 3]);
  });

  it('writes text messages without the costly rupee sign', () => {
    const settings = { ...startSettings(), channel: 'Text message' as const };
    const [message] = due([member(1, { remainingAmount: 1500, remaingAmtPayDate: '2026-06-10' })], '2026-06-09', [], settings);
    expect(message.channel).toBe('Text message');
    expect(message.text).toContain('Rs 1,500');
    expect(due([member(1)], '2026-11-08', [campaign({ channel: 'Text message' })])[0].channel).toBe('Text message');
    expect(messageLink({ contactNumber: 9000000001, text: 'Pay ₹5 & go' }, 'Text message')).toBe('sms:+919000000001?&body=Pay%20Rs%205%20%26%20go');
    expect(messageLink({ contactNumber: 9000000001, text: '₹5' }, 'WhatsApp')).toBe('https://wa.me/919000000001?text=%E2%82%B95');
  });

  it('counts how many text messages are charged', () => {
    expect(textMessageParts('a'.repeat(160))).toBe(1);
    expect(textMessageParts('a'.repeat(161))).toBe(2);
    expect(textMessageParts('नमस्ते'.padEnd(71, 'a'))).toBe(2);
  });

  it('writes the receipt into the welcome message', () => {
    const payment = { id: 3, receiptNo: 'R-0003', date: '2026-01-01', userId: 1, memberName: '', purpose: 'Registration', packageName: 'Gym (12 Months)', amount: 8000, method: 'UPI' as const, balance: 1000 };
    const owing = member(1, { remainingAmount: 1000, remaingAmtPayDate: '2026-02-01' });
    const text = eventMessage('Welcome', owing, payment, packages, startSettings(), '2026-01-01')!.text;
    expect(text).toContain('Receipt R-0003, 01/01/2026\nGym (12 Months)\nPaid: ₹8,000 by UPI\nStill to pay: ₹1,000 by 01/02/2026');
    expect(eventMessage('Welcome', owing, null, packages, startSettings(), '2026-01-01')!.text).not.toContain('Paid:');
    expect(eventMessage('Welcome', member(1, { messagesOk: false }), payment, packages, startSettings(), '2026-01-01')).toBeNull();
  });

  describe('updating the list', () => {
    const day = '2026-12-31';
    const run = (list: IMessage[], members: IUsers[], settings = startSettings(), time = '12:00') =>
      updateMessages(list, settings, `${day}T${time}:00`, d => due(members, d, [], settings));
    const automatic = () => ({ ...startSettings(), mode: 'Automatic' as const });

    it('never adds the same message twice, also after it was sent or skipped', () => {
      const first = run([], [member(1)]);
      expect(first.map(m => m.status)).toEqual(['To send']);
      expect(run(first, [member(1)])).toEqual(first);
      const skipped = [{ ...first[0], status: 'Skipped' as const }];
      expect(run(skipped, [member(1)])).toEqual(skipped);
    });

    it('takes back what is not needed any more', () => {
      expect(run(run([], [member(1)]), [member(1, { endDate: '2027-12-31' })])).toEqual([]);
    });

    it('sends by itself at the chosen time', () => {
      expect(run([], [member(1)], automatic(), '09:59')[0].status).toBe('Waiting');
      expect(run([], [member(1)], automatic(), '10:00')[0].status).toBe('Sent');
    });

    it('sends a receipt at once, but nothing from an earlier day', () => {
      const receipt: IMessage = { messageId: 1, key: 'Welcome 1:1:x', day, userId: 1, memberName: '', contactNumber: 1, kind: 'Welcome', channel: 'WhatsApp', text: '', status: 'To send', doneAt: null };
      expect(run([receipt], [], automatic(), '07:00')[0].status).toBe('Sent');
      expect(run([{ ...receipt, day: '2026-12-30' }], [], automatic())[0].status).toBe('To send');
    });
  });
});

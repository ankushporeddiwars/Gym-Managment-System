import { IEnquiry } from '../../app/dataModels/models/IEnquiry';
import { enquiryMessage, enquiryStage, groupByDue, matchesEnquiry } from './enquiry-stage';

const enquiry = (more: Partial<IEnquiry> = {}): IEnquiry => ({
  enquiryId: 1, firstName: 'Asha', lastName: 'Rao', contactNumber: 9876543210, email: '', gender: 'F', goal: 'Stay fit',
  source: 'Friend', packageId: null, note: '', date: '2026-01-01', status: 'Open', nextType: 'Call', nextDate: '2026-01-10',
  followUps: [], ...more
});

describe('enquiry stage', () => {
  it('follows from what has happened', () => {
    const followUps = [{ date: '2026-01-02', type: 'Call', outcome: 'Interested', note: '' }] as IEnquiry['followUps'];
    expect(enquiryStage(enquiry())).toBe('New');
    expect(enquiryStage(enquiry({ followUps }))).toBe('Following up');
    expect(enquiryStage(enquiry({ followUps, nextType: 'Trial' }))).toBe('Trial booked');
    expect(enquiryStage(enquiry({ status: 'Lost', nextType: null }))).toBe('Lost');
    expect(enquiryStage(enquiry({ status: 'Joined', nextType: null }))).toBe('Joined');
  });

  it('groups open enquiries by the day of the next contact', () => {
    const days = ['2026-01-18', '2026-01-10', '2026-01-17', '2026-01-09', '2026-01-08T00:00:00.000Z', '2026-01-11'];
    const all = [...days.map(nextDate => enquiry({ nextDate })), enquiry({ status: 'Lost', nextDate: null })];
    const groups = groupByDue(all, new Date(2026, 0, 10, 23, 30));
    expect(groups.map(g => [g.name, g.enquiries.map(e => e.nextDate!.slice(8, 10))])).toEqual([
      ['Overdue', ['08', '09']], ['Today', ['10']], ['Next 7 days', ['11', '17']], ['Later', ['18']],
    ]);
  });

  it('is found by every word', () => {
    expect(matchesEnquiry(enquiry(), ' rao friend ')).toBeTrue();
    expect(matchesEnquiry(enquiry(), 'rao google')).toBeFalse();
  });

  it('writes a message that fits the next contact', () => {
    expect(decodeURIComponent(enquiryMessage(enquiry()))).toContain('919876543210?text=Hi Asha, thank you for your interest');
    expect(decodeURIComponent(enquiryMessage(enquiry({ nextType: 'Trial' })))).toContain('is on 10/01/2026');
  });
});

import { IUsers } from '../../app/dataModels/models/IUser';
import { assignProblem } from './assign-plan';

describe('assignProblem', () => {
  const member = (extra: Partial<IUsers> = {}) =>
    ({ userId: 5, firstName: 'Asha', startDate: '2020-01-01', endDate: '2999-12-31', ...extra }) as IUsers;

  it('says what is in the way of a plan', () => {
    expect(assignProblem(member(), 1)).toBeNull();
    expect(assignProblem(member(), 1, { id: 1, name: 'This' })!.button).toBeUndefined();
    expect(assignProblem(member(), 1, { id: 2, name: 'Other' }))
      .toEqual({ text: 'Asha follows "Other" now. This plan would replace it.', button: 'Replace' });
    expect(assignProblem(member({ endDate: '2020-12-31' }), 1)!.button).toBe('Assign anyway');
  });
});

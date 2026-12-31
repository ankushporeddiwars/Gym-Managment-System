import { IUsers } from '../../app/dataModels/models/IUser';
import { memberStatus } from './member-status';

export interface AssignProblem {
    text: string;
    /** What the button says that assigns the plan all the same. Without it, it is not possible. */
    button?: string;
}

/**
 * Why a member cannot simply get a workout or diet plan, or null.
 * `current` is the plan of the same kind that the member follows now.
 */
export function assignProblem(member: IUsers, planId: number, current?: { id: number; name: string }): AssignProblem | null {
    if (current?.id === planId) {
        return { text: `${member.firstName} already follows this plan.` };
    }
    if (current) {
        return { text: `${member.firstName} follows "${current.name}" now. This plan would replace it.`, button: 'Replace' };
    }
    const status = memberStatus(member);
    return ['Active', 'Expiring soon'].includes(status) ? null
        : { text: `The membership of ${member.firstName} is not active (${status.toLowerCase()}).`, button: 'Assign anyway' };
}

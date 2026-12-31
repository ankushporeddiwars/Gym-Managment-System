import { gymSettings } from '../../config/gym-settings';
import { IExercise, IWorkout, IWorkoutDay } from '../../app/dataModels/models/IWorkout';
import { IUsers } from '../../app/dataModels/models/IUser';
import { whatsAppLink } from '../members/whatsapp';

/** Seconds of one set: "10 min" and "30 s" say it themselves, a number of repetitions takes about 45. */
function secondsOf(reps: string): number {
    const [, amount, unit] = /^\s*(\d+)\s*(min|s)/i.exec(reps) ?? [];
    return amount ? Number(amount) * (unit.toLowerCase() === 's' ? 1 : 60) : 45;
}

/** Roughly how long a day takes, in steps of 5 minutes, with the rest after each set. */
export function minutesOf(day: IWorkoutDay): number {
    const seconds = day.items.reduce((sum, item) => sum + item.sets * (secondsOf(item.reps) + item.rest), 0);
    return Math.max(5, Math.round(seconds / 300) * 5);
}

/** The names of the plans that contain an exercise. */
export const plansWith = (exerciseId: number, workouts: IWorkout[]): string[] =>
    workouts.filter(w => w.days.some(d => d.items.some(i => i.exerciseId === exerciseId))).map(w => w.name);

export const nameOf = (exerciseId: number, exercises: IExercise[]): string =>
    exercises.find(e => e.exerciseId === exerciseId)?.name ?? 'Unknown exercise';

/** The whole plan as text. */
export const workoutText = (workout: IWorkout, exercises: IExercise[]): string =>
    workout.days.map(day => [`*${day.name}*`, ...day.items.map(item =>
        `- ${nameOf(item.exerciseId, exercises)}: ${item.sets} x ${item.reps}${item.rest ? `, rest ${item.rest} s` : ''}${item.note ? ` (${item.note})` : ''}`
    )].join('\n')).join('\n\n');

/** A WhatsApp chat with the whole plan. */
export const workoutMessage = (member: IUsers, workout: IWorkout, exercises: IExercise[]): string => whatsAppLink(member,
    `Hi ${member.firstName}, here is your workout plan "${workout.name}" from ${gymSettings.name}:\n\n${workoutText(workout, exercises)}`);

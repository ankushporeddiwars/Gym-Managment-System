export const muscles = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio', 'Full body'];
export const workoutGoals = ['Build muscle', 'Lose weight', 'Get stronger', 'Stay fit'];
export const levels = ['Beginner', 'Intermediate', 'Advanced'];

/** An exercise of the library. */
export interface IExercise {
    exerciseId: number;
    name: string;
    muscle: string;
    equipment: string;
    howTo: string;
}

export interface IWorkoutItem {
    exerciseId: number;
    sets: number;
    /** Text, because it can be "10", "8-12" or "30 s". */
    reps: string;
    /** Seconds between two sets. */
    rest: number;
    note: string;
}

export interface IWorkoutDay {
    name: string;
    items: IWorkoutItem[];
}

/** A plan that can be given to many members. */
export interface IWorkout {
    workoutId: number;
    name: string;
    goal: string;
    level: string;
    days: IWorkoutDay[];
}

/** The plan a member follows now. A member has one at most: a new one replaces it. */
export interface IWorkoutAssignment {
    assignmentId: number;
    workoutId: number;
    userId: number;
    memberName: string;
    /** "2026-12-31" */
    startDate: string;
}

export interface ISaveExercise {
    ExerciseId: number;
    Name: string;
    Muscle: string;
    Equipment: string;
    HowTo: string;
}

export interface ISaveWorkout {
    WorkoutId: number;
    Name: string;
    Goal: string;
    Level: string;
    Days: { Name: string; Items: { ExerciseId: number; Sets: number; Reps: string; Rest: number; Note: string }[] }[];
}

export interface ISaveWorkoutAssignment {
    WorkoutId: number;
    UserId: number;
    StartDate: string;
}

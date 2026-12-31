import { Observable } from 'rxjs';
import {
    IExercise, ISaveExercise, ISaveWorkout, ISaveWorkoutAssignment, IWorkout, IWorkoutAssignment
} from '../../app/dataModels/models/IWorkout';

export abstract class WorkoutServiceBase {
    abstract getExercises(): Observable<IExercise[]>;
    abstract addExercise(exercise: ISaveExercise): Observable<any>;
    abstract updateExercise(exercise: ISaveExercise): Observable<any>;
    abstract removeExercise(exerciseId: number): Observable<any>;
    abstract getWorkouts(): Observable<IWorkout[]>;
    abstract add(workout: ISaveWorkout): Observable<any>;
    abstract update(workout: ISaveWorkout): Observable<any>;
    /** Also takes the plan away from the members who follow it. */
    abstract remove(workoutId: number): Observable<any>;
    abstract getAssignments(): Observable<IWorkoutAssignment[]>;
    /** Replaces the plan the member follows now, if there is one. */
    abstract assign(assignment: ISaveWorkoutAssignment): Observable<any>;
    abstract unassign(assignmentId: number): Observable<any>;
}

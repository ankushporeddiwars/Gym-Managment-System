import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import {
  IExercise, ISaveExercise, ISaveWorkout, ISaveWorkoutAssignment, IWorkout, IWorkoutAssignment
} from '../../app/dataModels/models/IWorkout';
import { WorkoutServiceBase } from '../proxy-api/workout-service.base';

@Injectable({
  providedIn: 'root'
})
export class WorkoutService extends WorkoutServiceBase {
  private readonly exerciseUrl = `${environment.endPointUrl}api/Exercise`;
  private readonly workoutUrl = `${environment.endPointUrl}api/Workout`;
  private readonly assignmentUrl = `${environment.endPointUrl}api/WorkoutAssignment`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getExercises(): Observable<IExercise[]> {
    return this.httpClient.get<IExercise[]>(this.exerciseUrl);
  }

  override addExercise(exercise: ISaveExercise): Observable<any> {
    return this.httpClient.post(this.exerciseUrl, exercise);
  }

  override updateExercise(exercise: ISaveExercise): Observable<any> {
    return this.httpClient.put(`${this.exerciseUrl}/${exercise.ExerciseId}`, exercise);
  }

  override removeExercise(exerciseId: number): Observable<any> {
    return this.httpClient.delete(`${this.exerciseUrl}/${exerciseId}`);
  }

  override getWorkouts(): Observable<IWorkout[]> {
    return this.httpClient.get<IWorkout[]>(this.workoutUrl);
  }

  override add(workout: ISaveWorkout): Observable<any> {
    return this.httpClient.post(this.workoutUrl, workout);
  }

  override update(workout: ISaveWorkout): Observable<any> {
    return this.httpClient.put(`${this.workoutUrl}/${workout.WorkoutId}`, workout);
  }

  override remove(workoutId: number): Observable<any> {
    return this.httpClient.delete(`${this.workoutUrl}/${workoutId}`);
  }

  override getAssignments(): Observable<IWorkoutAssignment[]> {
    return this.httpClient.get<IWorkoutAssignment[]>(this.assignmentUrl);
  }

  override assign(assignment: ISaveWorkoutAssignment): Observable<any> {
    return this.httpClient.post(this.assignmentUrl, assignment);
  }

  override unassign(assignmentId: number): Observable<any> {
    return this.httpClient.delete(`${this.assignmentUrl}/${assignmentId}`);
  }
}

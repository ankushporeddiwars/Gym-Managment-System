/** What was measured on one day. A member has one of these a day at most. */
export interface IMeasurement {
    measurementId: number;
    userId: number;
    /** "2026-12-31" */
    date: string;
    /** kg */
    weight: number;
    /** Percent */
    bodyFat: number | null;
    /** The rest in cm. null when it was not measured. */
    chest: number | null;
    waist: number | null;
    hips: number | null;
    arm: number | null;
    thigh: number | null;
    note: string;
}

export interface ISaveMeasurement {
    MeasurementId: number;
    UserId: number;
    Date: string;
    Weight: number;
    BodyFat: number | null;
    Chest: number | null;
    Waist: number | null;
    Hips: number | null;
    Arm: number | null;
    Thigh: number | null;
    Note: string;
}

export type MeasureKey = 'weight' | 'bodyFat' | 'chest' | 'waist' | 'hips' | 'arm' | 'thigh';

/** What can be measured, with the smallest and largest number that is not a typing mistake. */
export const measures: { key: MeasureKey; name: string; unit: string; min: number; max: number }[] = [
    { key: 'weight', name: 'Weight', unit: 'kg', min: 20, max: 400 },
    { key: 'bodyFat', name: 'Body fat', unit: '%', min: 2, max: 70 },
    { key: 'waist', name: 'Waist', unit: 'cm', min: 30, max: 250 },
    { key: 'chest', name: 'Chest', unit: 'cm', min: 30, max: 250 },
    { key: 'hips', name: 'Hips', unit: 'cm', min: 30, max: 250 },
    { key: 'arm', name: 'Upper arm', unit: 'cm', min: 10, max: 80 },
    { key: 'thigh', name: 'Thigh', unit: 'cm', min: 20, max: 120 },
];

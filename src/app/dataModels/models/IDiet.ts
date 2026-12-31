export const dietGoals = ['Lose weight', 'Build muscle', 'Gain weight', 'Stay fit'];
export const foodTypes = ['Vegetarian', 'With eggs', 'Non-vegetarian', 'Vegan'];

export interface IFoodItem {
    food: string;
    /** Text, because it can be "60 g", "1 cup" or "2 pieces". */
    amount: string;
    /** kcal, and grams of protein, of this amount. 0 when nobody has filled it in. */
    calories: number;
    protein: number;
}

export interface IMeal {
    name: string;
    /** "08:00" */
    time: string;
    items: IFoodItem[];
}

/** What to eat on a day. A plan can be given to many members. */
export interface IDiet {
    dietId: number;
    name: string;
    goal: string;
    foodType: string;
    /** Advice for the whole day, such as how much to drink. */
    note: string;
    meals: IMeal[];
}

/** The diet a member follows now. A member has one at most: a new one replaces it. */
export interface IDietAssignment {
    assignmentId: number;
    dietId: number;
    userId: number;
    memberName: string;
    /** "2026-12-31" */
    startDate: string;
}

export interface ISaveDiet {
    DietId: number;
    Name: string;
    Goal: string;
    FoodType: string;
    Note: string;
    Meals: { Name: string; Time: string; Items: { Food: string; Amount: string; Calories: number; Protein: number }[] }[];
}

export interface ISaveDietAssignment {
    DietId: number;
    UserId: number;
    StartDate: string;
}

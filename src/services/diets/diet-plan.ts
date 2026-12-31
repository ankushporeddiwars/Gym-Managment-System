import { gymSettings } from '../../config/gym-settings';
import { IDiet, IFoodItem } from '../../app/dataModels/models/IDiet';
import { IUsers } from '../../app/dataModels/models/IUser';
import { whatsAppLink } from '../members/whatsapp';

export interface FoodTotals {
    calories: number;
    protein: number;
}

export const totalsOf = (items: IFoodItem[]): FoodTotals => ({
    calories: items.reduce((sum, item) => sum + item.calories, 0),
    protein: items.reduce((sum, item) => sum + item.protein, 0),
});

/** The totals of the whole day. */
export const dayTotals = (diet: IDiet): FoodTotals => totalsOf(diet.meals.flatMap(meal => meal.items));

/** Every food of all plans once, with the amount it was used with last. Offered while typing. */
export function knownFoods(diets: IDiet[]): IFoodItem[] {
    const foods = new Map(diets.flatMap(d => d.meals.flatMap(m => m.items)).map(item => [item.food.toLowerCase(), item]));
    return Array.from(foods.values()).sort((a, b) => a.food.localeCompare(b.food));
}

/** The whole plan as text. */
export const dietText = (diet: IDiet): string => [
    ...diet.meals.map(meal => [`*${meal.name}, ${meal.time}*`, ...meal.items.map(item => `- ${item.food}: ${item.amount}`)].join('\n')),
    ...(diet.note ? [diet.note] : []),
].join('\n\n');

/** A WhatsApp chat with the whole plan. */
export const dietMessage = (member: IUsers, diet: IDiet): string => whatsAppLink(member,
    `Hi ${member.firstName}, here is your diet plan "${diet.name}" from ${gymSettings.name}:\n\n${dietText(diet)}\n\nPlease tell us if you have an allergy or a health condition.`);

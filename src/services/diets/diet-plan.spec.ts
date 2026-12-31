import { IDiet, IFoodItem } from '../../app/dataModels/models/IDiet';
import { IUsers } from '../../app/dataModels/models/IUser';
import { dayTotals, dietMessage, dietText, knownFoods } from './diet-plan';

const food = (name: string, amount: string, calories: number, protein: number): IFoodItem => ({ food: name, amount, calories, protein });
const diet: IDiet = {
  dietId: 1, name: 'Light & easy', goal: '', foodType: '', note: 'Drink water', meals: [
    { name: 'Breakfast', time: '08:00', items: [food('Oats', '60 g', 230, 8), food('Milk', '1 cup', 120, 6)] },
    { name: 'Lunch', time: '13:00', items: [food('oats', '80 g', 300, 10)] },
  ]
};

describe('diet plan', () => {
  it('adds up the day', () => {
    expect(dayTotals(diet)).toEqual({ calories: 650, protein: 24 });
  });

  it('knows every food once', () => {
    expect(knownFoods([diet]).map(f => `${f.food} ${f.amount}`)).toEqual(['Milk 1 cup', 'oats 80 g']);
  });

  it('writes the plan as text', () => {
    expect(dietText(diet)).toBe('*Breakfast, 08:00*\n- Oats: 60 g\n- Milk: 1 cup\n\n*Lunch, 13:00*\n- oats: 80 g\n\nDrink water');
    expect(dietMessage({ firstName: 'Asha', contactNumber: 9000000001 } as IUsers, diet)).toContain(encodeURIComponent('"Light & easy"'));
  });
});

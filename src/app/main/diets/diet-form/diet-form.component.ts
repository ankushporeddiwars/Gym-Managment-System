import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { DietList } from '../../../../services/diets/diet-list';
import { knownFoods } from '../../../../services/diets/diet-plan';
import { DietService } from '../../../../services/diets/diet.service';
import { dietGoals, foodTypes, IDiet, IFoodItem, IMeal, ISaveDiet } from '../../../dataModels/models/IDiet';
import { problemText } from '../../../../services/server-problem';

const text = (value: string) => new FormControl(value, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] });
/** May stay empty when nobody knows the number. */
const wholeNumber = (value: number | undefined, max: number) =>
  new FormControl<number | null>(value || null, [Validators.pattern(/^\d+$/), Validators.max(max)]);

const itemForm = (item?: IFoodItem) => new FormGroup({
  food: text(item?.food ?? ''),
  amount: text(item?.amount ?? ''),
  calories: wholeNumber(item?.calories, 5000),
  protein: wholeNumber(item?.protein, 500),
});
const mealForm = (meal: { name: string; time: string; items: (IFoodItem | undefined)[] }) => new FormGroup({
  name: text(meal.name),
  time: new FormControl(meal.time, { nonNullable: true, validators: Validators.required }),
  items: new FormArray(meal.items.map(itemForm), Validators.required),
});
/** Names and times offered for the meals of a new plan, in the order in which they are added. */
const usualMeals = [['Breakfast', '08:00'], ['Lunch', '13:00'], ['Dinner', '20:00'], ['Snack', '17:00'], ['Before training', '16:00']];

/** Makes a plan (dietPlans/new), copies one (dietPlans/new?copy=5) or changes one (dietPlans/5/edit). */
@Component({
  selector: 'app-diet-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  providers: [DietList],
  templateUrl: './diet-form.component.html',
  styleUrl: './diet-form.component.scss'
})
export class DietFormComponent implements OnInit {
  readonly list = inject(DietList);
  private readonly service = inject(DietService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** The plan being changed, or 0. */
  readonly id = toSignal(this.route.paramMap.pipe(map(params => Number(params.get('dietId')))), { initialValue: 0 });
  private readonly copyId = toSignal(this.route.queryParamMap.pipe(map(params => Number(params.get('copy')))), { initialValue: 0 });
  private readonly source = computed(() => this.list.diets().find(d => d.dietId === (this.id() || this.copyId())));
  readonly missing = computed(() => !!this.id() && !this.source());

  readonly goals = dietGoals;
  readonly foodTypes = foodTypes;
  readonly foods = computed(() => knownFoods(this.list.diets()));
  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: text(''),
    goal: new FormControl(dietGoals[0], { nonNullable: true }),
    foodType: new FormControl(foodTypes[0], { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
    meals: new FormArray(usualMeals.slice(0, 3).map(([name, time]) => mealForm({ name, time, items: [undefined] })), Validators.required),
  });
  private readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), { initialValue: this.form.getRawValue() });
  /** Of the whole day, while typing. */
  readonly totals = computed(() => {
    const items = this.value().meals.flatMap(meal => meal.items);
    return {
      calories: items.reduce((sum, item) => sum + Number(item.calories), 0),
      protein: items.reduce((sum, item) => sum + Number(item.protein), 0)
    };
  });

  constructor() {
    effect(() => {
      const source = this.source();
      if (source) {
        untracked(() => this.fill(source));
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  get meals() {
    return this.form.controls.meals;
  }

  addMeal(): void {
    const [name, time] = usualMeals.find(([usual]) => !this.meals.value.some(m => m.name === usual)) ?? ['', ''];
    this.meals.push(mealForm({ name, time, items: [undefined] }));
  }

  addItem(meal: number): void {
    this.meals.at(meal).controls.items.push(itemForm());
  }

  /** A food that another plan has too: takes over its amount and numbers, unless something is typed there already. */
  complete(meal: number, item: number): void {
    const group = this.meals.at(meal).controls.items.at(item);
    const { food, amount, calories, protein } = group.getRawValue();
    const known = this.foods().find(f => f.food.toLowerCase() === food.trim().toLowerCase());
    if (known && !amount.trim() && !calories && !protein) {
      group.patchValue({ food: known.food, amount: known.amount, calories: known.calories || null, protein: known.protein || null });
    }
  }

  save(): void {
    if (this.busy() || this.missing()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const plan = this.toApi();
    this.busy.set(true);
    (this.id() ? this.service.update(plan) : this.service.add(plan)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: answer => {
        this.toastr.success('Plan saved');
        const id = this.id() || answer?.dietId;
        this.router.navigate(id ? ['/main/dietPlans', id] : ['/main/dietPlans']);
      },
      error: problem => this.toastr.error(problemText(problem, 'The plan could not be saved')),
    });
  }

  private fill(plan: IDiet): void {
    this.meals.clear();
    plan.meals.forEach((meal: IMeal) => this.meals.push(mealForm(meal)));
    this.form.patchValue({ name: this.id() ? plan.name : `${plan.name} (copy)`, goal: plan.goal, foodType: plan.foodType, note: plan.note });
  }

  private toApi(): ISaveDiet {
    const value = this.form.getRawValue();
    return {
      DietId: this.id(), Name: value.name.trim(), Goal: value.goal, FoodType: value.foodType, Note: value.note.trim(),
      Meals: value.meals.sort((a, b) => a.time.localeCompare(b.time)).map(meal => ({
        Name: meal.name.trim(), Time: meal.time,
        Items: meal.items.map(item => ({
          Food: item.food.trim(), Amount: item.amount.trim(), Calories: Number(item.calories), Protein: Number(item.protein)
        }))
      }))
    };
  }
}

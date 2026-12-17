export type Sub = {
  id: string;
  number?: string;
  name: string;
  type: 'cold' | 'hot';
  ingredients: string[];
  fillingDetails?: string[];
  hint?: string;
};

// Menu descriptions are based on Jersey Mike's public menu. Store recipes and
// availability can vary; use the current in-store build chart as the authority.
export const subs: Sub[] = [
  { id: 'chicken-salad', name: 'Chicken Salad', type: 'cold', ingredients: ['Chicken salad'], fillingDetails: ['Roasted chicken breast', 'Mayonnaise', 'Celery', 'Black pepper'] },
  { id: '2', number: '2', name: "Jersey Shore's Favorite", type: 'cold', ingredients: ['Provolone', 'Ham', 'Cappacuolo'] },
  { id: '3', number: '3', name: 'Ham and Provolone', type: 'cold', ingredients: ['Provolone', 'Ham'] },
  { id: '14', number: '14', name: 'The Veggie', type: 'cold', ingredients: ['Swiss', 'Provolone', 'Green bell peppers'] },
  { id: '5', number: '5', name: 'The Super Sub', type: 'cold', ingredients: ['Provolone', 'Ham', 'Prosciuttini', 'Cappacuolo'] },
  { id: '7', number: '7', name: 'Turkey and Provolone', type: 'cold', ingredients: ['Provolone', 'Turkey'] },
  { id: '10', number: '10', name: 'Tuna Fish', type: 'cold', ingredients: ['Freshly made tuna salad'] },
  { id: '6', number: '6', name: 'Roast Beef and Provolone', type: 'cold', ingredients: ['Roast beef', 'Provolone'] },
  { id: '13', number: '13', name: 'The Original Italian', type: 'cold', ingredients: ['Provolone', 'Ham', 'Prosciuttini', 'Cappacuolo', 'Salami', 'Pepperoni'] },
  { id: '8', number: '8', name: 'Club Sub', type: 'cold', ingredients: ['Turkey', 'Ham', 'Provolone', 'Applewood smoked bacon', 'Mayonnaise'] },
  { id: '9', number: '9', name: 'Club Supreme', type: 'cold', ingredients: ['Roast beef', 'Turkey', 'Swiss', 'Applewood smoked bacon', 'Mayonnaise'] },
  { id: '1', number: '1', name: 'BLT', type: 'cold', ingredients: ['Bacon', 'Lettuce', 'Tomato', 'Mayonnaise'] },
  { id: '4', number: '4', name: 'The Number Four', type: 'cold', ingredients: ['Provolone', 'Prosciuttini', 'Cappacuolo'] },
  { id: '11', number: '11', name: 'Stickball Special', type: 'cold', ingredients: ['Provolone', 'Ham', 'Salami'] },
  { id: '12', number: '12', name: 'Cancro Special', type: 'cold', ingredients: ['Roast beef', 'Provolone', 'Pepperoni'] },
  { id: 'hot-italian', name: "Mike's Hot Italian", type: 'hot', ingredients: ['Ham', 'Salami', 'Pepperoni', 'Provolone', 'Grilled onions', 'Lettuce', 'Tomato', 'Chopped pepper relish'] },
  { id: '16', number: '16', name: "Mike's Chicken Philly", type: 'hot', ingredients: ['Chicken', 'Grilled onions', 'Peppers', 'White American cheese'] },
  { id: '42', number: '42', name: 'Chipotle Chicken Cheese Steak', type: 'hot', ingredients: ['Chicken', 'Grilled onions', 'Peppers', 'White American cheese', 'Chipotle mayo'] },
  { id: '55', number: '55', name: 'Big Kahuna Chicken Cheese Steak', type: 'hot', ingredients: ['Chicken', 'Grilled onions', 'Peppers', 'Mushrooms', 'Jalapeños', 'Extra white American cheese'] },
  { id: '26', number: '26', name: 'Bacon Ranch Chicken Cheese Steak', type: 'hot', ingredients: ['Chicken', 'Applewood smoked bacon', 'Lettuce', 'Tomato', 'White American cheese', 'Ranch dressing'] },
  { id: '31', number: '31', name: 'California Chicken Cheese Steak', type: 'hot', ingredients: ['Chicken', 'Lettuce', 'Tomato', 'Mayonnaise', 'White American cheese'], hint: 'Not available at all locations' },
  { id: '44', number: '44', name: 'Buffalo Chicken Cheese Steak', type: 'hot', ingredients: ['Chicken', "Frank's RedHot sauce", 'Lettuce', 'Tomato', 'White American cheese', 'Blue cheese dressing'] },
  { id: '17', number: '17', name: "Mike's Famous Philly", type: 'hot', ingredients: ['Steak', 'Grilled onions', 'Peppers', 'White American cheese'] },
  { id: '43', number: '43', name: 'Chipotle Cheese Steak', type: 'hot', ingredients: ['Steak', 'Grilled onions', 'Peppers', 'White American cheese', 'Chipotle mayo'] },
  { id: '56', number: '56', name: 'Big Kahuna Cheese Steak', type: 'hot', ingredients: ['Steak', 'Grilled onions', 'Peppers', 'Mushrooms', 'Jalapeños', 'Extra white American cheese'] },
];

export const mikesWay = ['Onions', 'Lettuce', 'Tomatoes', 'Vinegar', 'Oil', 'Oregano', 'Salt'];

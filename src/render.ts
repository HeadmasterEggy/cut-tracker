import { renderToday } from './views/today';
import { renderWeight } from './views/weight';
import { renderLib } from './views/foods';
import { renderRecipes } from './views/recipes';
import { renderWorkout } from './views/workout';
import { renderSettings } from './views/settings';

export function renderAll() { renderToday(); renderWeight(); renderLib(); renderRecipes(); renderWorkout(); renderSettings(); }

import { renderToday } from './views/today';
import { renderWeight } from './views/weight';
import { renderLib } from './views/foods';
import { renderRecipes } from './views/recipes';
import { renderSettings } from './views/settings';

export function renderAll() { renderToday(); renderWeight(); renderLib(); renderRecipes(); renderSettings(); }

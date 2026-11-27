import { AppMarker } from './AppMarker.js';
import { Circuit } from './Circuit.js';
import { Load } from './Load.js';
import { Person } from './Person.js';
import { PowerPlan } from './PowerPlan.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  PowerPlan: PowerPlan;
  Circuit: Circuit;
  Load: Load;
};

export const schema = [Person, AppMarker, PowerPlan, Circuit, Load];

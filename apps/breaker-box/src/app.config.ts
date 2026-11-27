/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-admin', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Production electrician' },
  { sub: 'demo-caterer', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Caterer vendor' },
  { sub: 'demo-dj', name: 'Maya Lin', email: 'maya@example.com', isAdmin: false, role: 'DJ Audio vendor' },
  { sub: 'demo-viewer', name: 'Jordan Park', email: 'jordan@example.com', isAdmin: false, role: 'Venue viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'breaker-box',
  title: 'Breaker Box',
  tagline: 'Event power plan, phase balance & voltage drop',
  accent: 'gold',
  logoPaths: [
    'M4 3h16v18H4z',
    'M8 7h8M8 12h8M8 17h4',
    'M15 15l2 2 2-3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Distro board', end: true },
    { to: '/loads', label: 'Load list' },
    { to: '/rewire', label: 'Rewire' },
    { to: '/single-line', label: 'Single-line' },
    { to: '/hire-list', label: 'Hire list' },
    { to: '/about', label: 'About' },
  ],
};

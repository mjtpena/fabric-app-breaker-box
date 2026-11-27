import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Breaker Box — Event Power Plan',
  scenes: [
    {
      say: 'The marquee party trips the breaker at 20:50 because the caterer’s urn, the DJ, and 300 metres of fairy lights share one circuit.',
      path: '/',
    },
    {
      say: 'Breaker Box opens the metal distribution board: three busbars across the top, nine DIN-rail breakers below, with live 80-percent load meters and voltage-drop needles.',
      waitMs: 1200,
    },
    {
      say: 'Switch to the Voltage drop lens to spot the 40-metre 1.5 mm² fairy-light run failing above five percent.',
      act: async (page) => {
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Voltage drop/ }).click();
      },
    },
    {
      say: 'Focus the Catering Hot circuit from the Today panel — it sits at 94 percent of its continuous limit.',
      act: async (page) => {
        await page.getByRole('button', { name: /Near 80% limit: C1 Catering Hot/ }).click();
      },
    },
    {
      say: 'Run the Kettle test: drop a 2.4 kilowatt urn onto C1 and watch the breaker flip to TRIPPED and the pilot lamp go out.',
      act: async (page) => {
        await page.getByRole('button', { name: 'Drop 2.4kW kettle' }).click();
      },
    },
    {
      say: 'Switch to the List view — the exact same tripped breaker and headroom numbers appear in the accessible table.',
      act: async (page) => {
        await page.getByRole('radio', { name: 'List' }).click();
      },
    },
    {
      say: 'Open Rewire to apply the greedy phase-balance moves and bring L1, L2, and L3 under twenty percent imbalance.',
      path: '/rewire',
    },
    {
      say: 'Finally, Hire list sizes the silenced generator with 25 percent headroom and upgrades any failing cable runs automatically.',
      path: '/hire-list',
    },
  ],
};

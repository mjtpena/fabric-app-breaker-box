import { entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class PowerPlan {
  @uuid() id!: string;
  @text({ min: 3, max: 80 }) planName!: string;
  @text({ min: 1, max: 120 }) venue!: string;
  @int() supplyVolts!: number;
  @int() phases!: number;
  @int() supplyAmpsPerPhase!: number;
  @text({ min: 1, max: 64 }) ownerSub!: string;
  @text({ min: 1, max: 100 }) ownerName!: string;
}

import { decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type LoadKind = 'resistive' | 'led' | 'motor' | 'electronic' | 'heating';
export type LoadDuty = 'continuous' | 'intermittent';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.addedBySub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.addedBySub).or(claims.sub.eq(item.ownerSub)),
  exclude: ['planId', 'ownerSub', 'addedBySub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.addedBySub).or(claims.sub.eq(item.ownerSub)),
})
export class Load {
  @uuid() id!: string;
  @uuid() planId!: string;
  @text({ min: 1, max: 64 }) ownerSub!: string;
  @uuid({ optional: true }) circuitId?: string;
  @text({ min: 3, max: 60 }) label!: string;
  @text({ min: 1, max: 60 }) vendor!: string;
  @int() watts!: number;
  @int() qty!: number;
  @decimal() pf!: number;
  @set('resistive', 'led', 'motor', 'electronic', 'heating') kind!: LoadKind;
  @decimal() inrush!: number;
  @set('continuous', 'intermittent') duty!: LoadDuty;
  @text({ min: 1, max: 40 }) area!: string;
  @text({ min: 1, max: 64 }) addedBySub!: string;
}

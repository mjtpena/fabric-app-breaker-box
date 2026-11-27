import { boolean, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type Phase = 'L1' | 'L2' | 'L3';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['planId', 'ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Circuit {
  @uuid() id!: string;
  @uuid() planId!: string;
  @text({ min: 1, max: 64 }) ownerSub!: string;
  @text({ min: 3, max: 40 }) label!: string;
  @set('L1', 'L2', 'L3') phase!: Phase;
  @int() breakerAmps!: number;
  @decimal() cableMm2!: number;
  @decimal() cableLengthM!: number;
  @boolean() rcd!: boolean;
  @boolean() outdoor!: boolean;
}

import { distance, type Point } from './navigation'
import { sniff, type Lead } from './scent'
import type { Mystery } from './mystery'

export type Reading = {
  lead: Lead
  direction: number
  strength: number
  trend: 'faint' | 'stronger' | 'fading' | 'close'
  check: boolean
}

// Keep the first direction open at the slipper. A few steps commit to a scent.
// The player can turn around, cross the fork, or try the other side first.
export class Trail {
  private forkX?: number
  private switchAt = 0
  private anchor?: Point
  private previous?: Lead
  private trend: Reading['trend'] = 'faint'
  private checkUntil = 0

  read(q: Mystery, pos: Point, t: number, ask: boolean): Reading {
    if (this.forkX === undefined) {
      this.forkX = q.step === 'choose' ? pos.x : 130
      this.switchAt = t + 3.2
    }
    if (q.step === 'choose') {
      const dx = pos.x - this.forkX
      if (Math.abs(dx) > 18) {
        q.select(dx < 0 ? 'food' : 'familiar')
      } else if (ask || t >= this.switchAt) {
        q.lead = q.lead === 'food' ? 'familiar' : 'food'
        this.switchAt = t + 3.2
      }
    } else if (!q.clues.length) {
      if (pos.x < this.forkX - 18) q.select('food')
      if (pos.x > this.forkX + 18) q.select('familiar')
    }

    const lead = q.lead
    const { strength, direction } = sniff(pos, lead)
    if (ask) this.checkUntil = t + 1.25
    if (!this.anchor || this.previous !== lead) {
      this.previous = lead
      this.trend = 'faint'
      this.anchor = {...pos}
    }
    // Compare samples over ground distance so joystick noise and frame rate
    // cannot flip the pose. Hold the last reading while the player stops.
    if (distance(this.anchor, pos) >= 14) {
      const delta = strength - sniff(this.anchor, lead).strength
      if (Math.abs(delta) > .001) this.trend = delta > 0 ? 'stronger' : 'fading'
      this.anchor = {...pos}
    }
    // The sample peaks at the cart/pots, a few steps before the witness.
    // Don't send the player back across the peak while closing that gap.
    const dx = q.destination.x - pos.x
    const approach = Math.sign(dx) !== direction
    const close = Math.abs(dx) < 65
    const trend = close ? 'close' : approach ? 'stronger' : this.trend
    return {
      lead, strength, trend, check: t < this.checkUntil,
      direction: approach || close ? Math.sign(dx) || (lead === 'food' ? -1 : 1) : direction
    }
  }
}

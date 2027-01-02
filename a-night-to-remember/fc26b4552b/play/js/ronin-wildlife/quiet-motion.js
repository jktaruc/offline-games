// Slow rib movement has a shorter rise, a longer release and a pause at
// the bottom. Absolute pose time keeps the curve independent of frame rate.
const {sin,cos,min,max} = Math;
export function respiration(phase) {
  return sin(phase-.22*cos(phase)+.16*(1+sin(phase)));
}

// Close briskly, briefly meet, then ease open. In particular a blink
// should still read as a closure on a 30 Hz display.
export function eyelid(elapsed) {
  const x=min(1,max(0,(Math.abs(elapsed)-.021)/(elapsed<0 ? .052 : .098)));
  return .04+.96*x*x*(3-2*x);
}

// A camera in his hands trembles: a sum of three slow sways at frequencies (HZ) no step keeps time
// with, so it never reads as a beat (operator/on_foot.mjs; operator/frames.mjs `hands`).
//
//   tremble(t, k0) -> -1 .. 1   at t seconds; k0 a phase, one for each axis

const HZ = [1.7, 2.9, 4.6];

export const tremble = (t, k0) => HZ.reduce((sum, hz, i) => sum + Math.sin(2 * Math.PI * hz * t + k0 + i * 2.1), 0) / HZ.length;

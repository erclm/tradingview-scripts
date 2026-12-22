// Explicitly reproduce the original published modes for the archived studies.
// New behavior is tested directly through pine.mjs with no input overrides.
import { replay as run } from './pine.mjs';
export { aggregate, candle } from './pine.mjs';

export function replay(code, bars, inputs = {}, ...rest) {
  const earlier = code.includes('indicator("Crayon"')
    ? { view: 'All events', live: true }
    : { mode: 'Steady' };
  return run(code, bars, { ...earlier, ...inputs }, ...rest);
}

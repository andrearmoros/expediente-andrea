import { simulatedGuests } from './invitados.js';

const advance = step => ({ type: 'step', ref: 'juego', value: String(step), agent: 'andrea', agency: 'objetivo' });

export const startsOver = (state, target) => target <= state.step;

export const batchesToLeave = (state, held) => [simulatedGuests(state, held), [advance(state.step + 1)]].filter(batch => batch.length);

import { AGENCIES, AGENTS, LOCKS, QUIZZES } from './data.js';
import { stepInfo, quizOptions } from './game.js';
import { REHEARSAL_PHOTO } from './foto-ensayo.js';

const answersRight = (agentIndex, questionIndex) => (agentIndex + questionIndex) % 3 !== 0;

function quizValue(question, agentIndex, questionIndex) {
  if (answersRight(agentIndex, questionIndex)) return question.answer[0];
  const wrong = quizOptions(question).map(([value]) => value).filter(value => !question.answer.includes(value));
  return wrong[(agentIndex + questionIndex) % wrong.length];
}

export function simulatedGuests(state, held) {
  const info = stepInfo(state.step);
  if (!info) return [];
  const free = state.players.filter(a => !held.has(a.id));
  const act = (agent, event) => ({ ...event, agent: agent.id, agency: state.agencyOf(agent.id) });
  const onePerAgency = (ready, event) => Object.keys(AGENCIES).filter(k => !ready(k)).flatMap(k => {
    const agent = free.find(a => state.agencyOf(a.id) === k);
    return agent ? [act(agent, event)] : [];
  });

  const confirmations = state.pending.filter(p => !p.denied).flatMap(p => {
    const rival = free.find(a => a.id === p.target);
    return rival ? [act(rival, { type: 'confirm', ref: p.id, value: 'si' })] : [];
  });
  if (info.kind === 'photo') {
    const sent = k => (state.done[info.ref] || []).some(d => d.agency === k);
    return [...confirmations, ...onePerAgency(sent, { type: 'mission', mission: info.ref, photo: REHEARSAL_PHOTO })];
  }
  if (info.kind === 'lock') {
    const { solution } = LOCKS.find(l => l.id === info.ref);
    return [...confirmations, ...onePerAgency(k => state.locks[info.ref][k].opened, { type: 'lock', lock: info.ref, answer: solution })];
  }
  const answers = free.flatMap(agent => QUIZZES.find(q => q.id === info.ref).questions.flatMap((question, i) => {
    const ref = `${info.ref}-${question.id}`;
    return state.answers[ref]?.[agent.id] ? [] : [act(agent, { type: 'quiz', ref, value: quizValue(question, AGENTS.indexOf(agent), i) })];
  }));
  return [...confirmations, ...answers];
}

/** @param {number} score */
export function leadTemperature(score) {
  return score >= 75 ? 'Quente' : score >= 50 ? 'Morna' : 'Fria';
}

/** @param {import('./web-lead-types').WebLeadQualification | null | undefined} q */
export function qualificationAnswers(q) {
  if (!q) return [];
  return [
    ['Como pretende comprar?', q.financing_method],
    ['Quando pretende mudar-se?', q.move_timeframe],
    ['Que visita prefere?', q.visit_type],
    ['Origem', q.source_url],
    ['Privacidade', q.privacy_accepted === true ? 'Aceite' : q.privacy_accepted === false ? 'Não aceite' : null],
  ].filter((entry) => Boolean(entry[1]));
}

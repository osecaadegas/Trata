import type { WebLeadQualification } from '../lib/web-lead-types';
import { qualificationAnswers } from '../lib/qualification.mjs';

export function LeadQualification({ qualification }: { qualification?: WebLeadQualification | null }) {
  const answers = qualificationAnswers(qualification);
  if (!answers.length) return null;
  return (
    <section className="card overflow-hidden" aria-label="Respostas do formulário">
      <header className="border-b border-line/60 px-4 py-3">
        <h2 className="text-[14px] font-semibold text-t1">Respostas do formulário</h2>
        <p className="mt-1 text-[11px] text-t4">Qualificação recebida no pedido original</p>
      </header>
      <dl className="grid gap-4 p-4 sm:grid-cols-2">
        {answers.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] uppercase tracking-wide text-t4">{label}</dt>
            <dd className="mt-1 break-words text-[13px] text-t1">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

-- Contact permission is separate from optional marketing consent.
-- The existing CRM capture trigger reads privacy_consent from each inquiry.
alter table public.inquiries
  add column if not exists privacy_consent boolean not null default false;

comment on column public.inquiries.privacy_consent is
  'Visitor accepted the privacy notice and contact for this inquiry; does not opt into marketing.';

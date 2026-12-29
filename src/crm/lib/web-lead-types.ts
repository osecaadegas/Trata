export interface WebLeadQualification {
  form_id?: string;
  financing_method?: string;
  move_timeframe?: string;
  visit_type?: string;
  privacy_accepted?: boolean;
  source_url?: string;
  property_slug?: string;
  source_property_title?: string;
  source_property_municipality?: string;
  source_property_district?: string;
  submission_id?: string;
  hydrated_at?: string;
  suggested_score?: number;
  property_id?: string | null;
  property_title?: string | null;
  property_price?: number | null;
  property_type?: string | null;
  property_bedrooms?: number | null;
  property_municipality?: string | null;
  property_district?: string | null;
  budget_max_is_reference?: boolean;
}

export interface WebLeadAlertPayload {
  lead_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  qualification: WebLeadQualification;
  score: number;
  assigned_consultant: string | null;
}

export interface WebLeadAlertClaim {
  id: string;
  token: string;
  payload: WebLeadAlertPayload;
  recipients: string[];
}

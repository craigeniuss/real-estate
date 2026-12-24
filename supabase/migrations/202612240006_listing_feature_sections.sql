-- Per-property Accessibility Features and Nearby & Community copy.
-- Run after 202612230005_grokbot_listing_details.sql.

alter table public.properties
  add column if not exists accessibility_features text,
  add column if not exists nearby_community text;

notify pgrst, 'reload schema';

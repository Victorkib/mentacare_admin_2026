-- Add Firebase ID mapping columns for deterministic dual-write.

alter table if exists public.admins add column if not exists firebase_id text unique;
alter table if exists public.users add column if not exists firebase_id text unique;
alter table if exists public.appointments add column if not exists firebase_id text unique;
alter table if exists public.articles add column if not exists firebase_id text unique;
alter table if exists public.notifications add column if not exists firebase_id text unique;
alter table if exists public.channels add column if not exists firebase_id text unique;
alter table if exists public.messages add column if not exists firebase_id text unique;
alter table if exists public.reviews add column if not exists firebase_id text unique;
alter table if exists public."articleReviews" add column if not exists firebase_id text unique;

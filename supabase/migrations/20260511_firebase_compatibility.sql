-- Firebase compatibility for legacy string identifiers and fields.
alter table if exists public.appointments drop constraint if exists "appointments_patientId_fkey";
alter table if exists public.appointments drop constraint if exists "appointments_professionalId_fkey";
alter table if exists public.notifications drop constraint if exists "notifications_userId_fkey";
alter table if exists public.messages drop constraint if exists "messages_channelId_fkey";
alter table if exists public."articleReviews" drop constraint if exists "articleReviews_articleId_fkey";
alter table if exists public.availability drop constraint if exists "availability_professionalId_fkey";

drop policy if exists "Users can read their own appointments" on public.appointments;
drop policy if exists "Patients can create appointments" on public.appointments;
drop policy if exists "Parties can update their appointment" on public.appointments;
drop policy if exists "Users can read own notifications" on public.notifications;
drop policy if exists "Users can update own notifications" on public.notifications;
drop policy if exists "Professionals can manage their own availability" on public.availability;
drop policy if exists "Channel members can read messages" on public.messages;

alter table if exists public.appointments alter column "patientId" type text using "patientId"::text;
alter table if exists public.appointments alter column "professionalId" type text using "professionalId"::text;
alter table if exists public.notifications alter column "userId" type text using "userId"::text;
alter table if exists public.messages alter column "channelId" type text using "channelId"::text;
alter table if exists public."articleReviews" alter column "articleId" type text using "articleId"::text;
alter table if exists public.availability alter column "professionalId" type text using "professionalId"::text;

alter table if exists public.availability add column if not exists firebase_id text unique;

alter table if exists public.users add column if not exists uid text;
alter table if exists public.users add column if not exists "identificationCard" jsonb;
alter table if exists public.users add column if not exists documents jsonb;
alter table if exists public.users add column if not exists "assignedTherapist" text;
alter table if exists public.users add column if not exists "assigned_therapist" text;
alter table if exists public.users add column if not exists "incomingCall" jsonb;

alter table if exists public.articles add column if not exists "imageUrl" text;
alter table if exists public.articles add column if not exists author text;
alter table if exists public.articles add column if not exists views integer default 0;
alter table if exists public.articles add column if not exists "isPublished" boolean default false;
alter table if exists public.articles add column if not exists "publishedAt" timestamptz;
alter table if exists public.articles add column if not exists featured boolean default false;

alter table if exists public.admins add column if not exists isActive boolean default true;

create policy "Users can read their own appointments"
on public.appointments
for select
to public
using (((auth.uid())::text = "patientId") OR ((auth.uid())::text = "professionalId"));

create policy "Patients can create appointments"
on public.appointments
for insert
to public
with check (((auth.uid())::text = "patientId"));

create policy "Parties can update their appointment"
on public.appointments
for update
to public
using (((auth.uid())::text = "patientId") OR ((auth.uid())::text = "professionalId"));

create policy "Users can read own notifications"
on public.notifications
for select
to public
using (((auth.uid())::text = "userId") OR "userId" = 'all');

create policy "Users can update own notifications"
on public.notifications
for update
to public
using (((auth.uid())::text = "userId"));

create policy "Professionals can manage their own availability"
on public.availability
for all
to public
using (((auth.uid())::text = "professionalId"));

create policy "Channel members can read messages"
on public.messages
for select
to public
using (exists (
  select 1
  from public.channels
  where ((channels.id)::text = messages."channelId") and ((auth.uid())::text = any (channels.members))
));

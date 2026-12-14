-- ==============================================================================
-- FlyCRM Local Development Seed Data
-- Clearly labeled DEMO DATA for local development only.
--
-- IMPORTANT:
-- 1. First create auth users in Supabase Auth (Dashboard -> Authentication -> Users)
--    e.g. admin@flycrm.local and employee1@flycrm.local, employee2@flycrm.local
-- 2. Promote your admin user in SQL Editor:
--      update public.profiles set role = 'admin', full_name = 'Alex Morgan'
--      where email = 'admin@flycrm.local';
-- 3. Then run this seed script to populate sample demo leads & follow-ups.
-- ==============================================================================

do $$
declare
  v_admin_id uuid;
  v_emp1_id uuid;
  v_emp2_id uuid;
  v_lead1_id uuid := gen_random_uuid();
  v_lead2_id uuid := gen_random_uuid();
  v_lead3_id uuid := gen_random_uuid();
  v_lead4_id uuid := gen_random_uuid();
  v_lead5_id uuid := gen_random_uuid();
  v_lead6_id uuid := gen_random_uuid();
begin
  select id into v_admin_id from public.profiles where role = 'admin' limit 1;
  select id into v_emp1_id from public.profiles where role = 'employee' order by created_at asc limit 1;
  select id into v_emp2_id from public.profiles where role = 'employee' order by created_at asc offset 1 limit 1;

  -- Skip demo lead creation if no leads exist yet is false
  if exists (select 1 from public.leads limit 1) then
    raise notice 'Leads already exist; skipping demo seed.';
    return;
  end if;

  insert into public.leads (
    id, external_id, name, phone, normalized_phone, email, company,
    source, campaign, platform, message, status, assigned_to, assigned_at,
    created_at, last_contacted_at, closed_at
  ) values
    (
      v_lead1_id, 'DEMO-GS-1001', 'Priya Sharma', '+91 98765 43210', '919876543210',
      'priya@example.com', 'Horizon Studio', 'Google Sheet', 'Spring Demo', 'Meta Ads',
      'Looking for a 15-seat CRM plan for our sales desk.', 'Interested',
      v_emp1_id, now() - interval '3 days', now() - interval '4 days', now() - interval '1 day', null
    ),
    (
      v_lead2_id, 'DEMO-GS-1002', 'Daniel Carter', '+1 415 555 0142', '14155550142',
      'daniel@carterops.io', 'Carter Ops', 'Google Sheet', 'Inbound Web', 'Google Ads',
      'Need callback tomorrow morning regarding onboarding.', 'Follow-up Required',
      v_emp1_id, now() - interval '2 days', now() - interval '2 days', now() - interval '12 hours', null
    ),
    (
      v_lead3_id, 'DEMO-GS-1003', 'Ananya Nair', '+91 99887 76655', '919988776655',
      'ananya@brightwave.in', 'BrightWave', 'Website', 'Pricing Page', 'Organic',
      'Ready to finalize annual contract this week.', 'Won / Closed',
      v_emp1_id, now() - interval '6 days', now() - interval '7 days', now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_lead4_id, 'DEMO-GS-1004', 'Marcus Lee', '+1 212 555 0198', '12125550198',
      'marcus@leeventures.com', 'Lee Ventures', 'Referral', 'Partner Program', 'Referral',
      'Referred by existing customer; wants product walkthrough.', 'Qualified',
      coalesce(v_emp2_id, v_emp1_id), now() - interval '1 day', now() - interval '2 days', now() - interval '6 hours', null
    ),
    (
      v_lead5_id, 'DEMO-GS-1005', 'Sofia Alvarez', '+1 305 555 0177', '13055550177',
      'sofia@solaris.co', 'Solaris Media', 'Google Sheet', 'Summer Launch', 'Instagram',
      'Requested pricing brochure.', 'New',
      null, null, now() - interval '5 hours', null, null
    ),
    (
      v_lead6_id, 'DEMO-GS-1006', 'Rohan Mehta', '+91 98111 22334', '919811122334',
      'rohan@mehtalogistics.com', 'Mehta Logistics', 'Google Sheet', 'B2B Outreach', 'LinkedIn',
      'Budget frozen until next quarter.', 'Lost',
      coalesce(v_emp2_id, v_emp1_id), now() - interval '10 days', now() - interval '12 days', now() - interval '5 days', now() - interval '5 days'
    );

  if v_emp1_id is not null then
    insert into public.follow_ups (
      lead_id, assigned_to, created_by, title, follow_up_type, message, follow_up_at, status
    ) values
      (
        v_lead1_id, v_emp1_id, coalesce(v_admin_id, v_emp1_id),
        'Send proposal walkthrough', 'Call',
        'Internal note: Confirm seat count and billing cycle.',
        now() + interval '3 hours', 'Pending'
      ),
      (
        v_lead2_id, v_emp1_id, v_emp1_id,
        'Overdue discovery follow-up', 'WhatsApp',
        'Internal note: Lead asked for quick reminder on WhatsApp.',
        now() - interval '4 hours', 'Pending'
      );
  end if;

  if coalesce(v_emp2_id, v_emp1_id) is not null then
    insert into public.follow_ups (
      lead_id, assigned_to, created_by, title, follow_up_type, message, follow_up_at, status
    ) values
      (
        v_lead4_id, coalesce(v_emp2_id, v_emp1_id), coalesce(v_admin_id, v_emp1_id),
        'Demo call with Marcus', 'Meeting',
        'Internal note: Prepare enterprise security FAQ.',
        now() + interval '1 day', 'Pending'
      );
  end if;
end $$;

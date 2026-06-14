/*
  # Schedule daily BCV rates fetch
  - Enables pg_cron + pg_net
  - Cron job at 04:05 UTC (00:05 Venezuela UTC-4) calling the edge function
*/

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

DO $$
DECLARE
  v_jobid bigint;
BEGIN
  SELECT j.jobid INTO v_jobid FROM cron.job j WHERE j.jobname = 'fetch-bcv-rates-daily';
  IF v_jobid IS NOT NULL THEN
    PERFORM cron.unschedule(v_jobid);
  END IF;
END $$;

SELECT cron.schedule(
  'fetch-bcv-rates-daily',
  '5 4 * * *',
  $job$
  SELECT net.http_post(
    url := 'https://qnblzvuhyuijaohpikmd.supabase.co/functions/v1/fetch-bcv-rates',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $job$
);

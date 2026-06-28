
-- Fix trigger function: map 'error'/'failed' severity to 'critical' (constraint: info/warning/critical only)
CREATE OR REPLACE FUNCTION notify_api_test_failure()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.test_status IN ('failed','timeout','error') THEN
    INSERT INTO api_monitoring_alerts (provider, alert_type, severity, message, status, triggered_at)
    VALUES (
      NEW.source_name,
      'consecutive_failures',
      CASE WHEN NEW.test_status = 'timeout' THEN 'warning' ELSE 'critical' END,
      'API test ' || NEW.test_status || ' for ' || NEW.source_name ||
        COALESCE(': ' || NEW.error_message, ''),
      'open',
      now()
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Fix check_expiring_api_keys: only info/warning/critical allowed
CREATE OR REPLACE FUNCTION check_expiring_api_keys()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO api_monitoring_alerts (provider, alert_type, severity, message, status, triggered_at)
  SELECT
    source_name,
    'key_expiry',
    CASE
      WHEN expiration_date <= CURRENT_DATE + interval '7 days'  THEN 'critical'
      WHEN expiration_date <= CURRENT_DATE + interval '14 days' THEN 'warning'
      ELSE 'info'
    END,
    'API key for ' || source_name || ' (' || provider_name || ') expires on ' ||
      to_char(expiration_date, 'YYYY-MM-DD'),
    'open',
    now()
  FROM api_key_manager
  WHERE expiration_date IS NOT NULL
    AND expiration_date <= CURRENT_DATE + interval '30 days'
    AND status = 'active';
END;
$$;

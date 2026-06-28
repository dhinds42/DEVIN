-- Seed the debug_mode system setting (admin-controlled).
-- Uses the existing system_settings schema: key / value / category / description.
INSERT INTO system_settings (key, value, description, category, is_public)
VALUES (
  'debug_mode',
  'false'::jsonb,
  'Enables development diagnostics for Security Center and system hooks. Only visible to Admin users.',
  'security',
  false
)
ON CONFLICT (key) DO NOTHING;

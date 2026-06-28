-- Fix constraint on extraction_templates confidence_threshold to 0-10 scale
ALTER TABLE extraction_templates
  DROP CONSTRAINT IF EXISTS extraction_templates_confidence_threshold_check;

ALTER TABLE extraction_templates
  ADD CONSTRAINT extraction_templates_confidence_threshold_check
  CHECK (confidence_threshold >= 0 AND confidence_threshold <= 10);

-- Also add html to file_type if missing
ALTER TABLE extraction_templates
  DROP CONSTRAINT IF EXISTS extraction_templates_file_type_check;

ALTER TABLE extraction_templates
  ADD CONSTRAINT extraction_templates_file_type_check
  CHECK (file_type IN ('pdf','xlsx','csv','docx','html','other'));

-- Also add report_type if missing
ALTER TABLE extraction_templates
  DROP CONSTRAINT IF EXISTS extraction_templates_report_type_check;

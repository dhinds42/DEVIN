-- Seed the Benchmark File Extraction Agent
INSERT INTO ai_agents (
  agent_type,
  display_name,
  agent_name,
  description,
  system_prompt,
  model,
  max_tokens,
  is_enabled,
  status,
  provider,
  output_schema,
  input_schema,
  configuration,
  token_tracking_enabled,
  cost_tracking_enabled
)
SELECT
  'benchmark_file_extraction',
  'Benchmark File Extraction Agent',
  'Benchmark File Extraction Agent',
  'Extracts structured benchmark metrics from uploaded source files (PDF, Excel, CSV, ATRI, ATA, BTS, IRS SOI, TRB) for use in the Transportation Business Health Index. Returns a JSON array of benchmark metrics.',
  'You are the TBHI Benchmark File Extraction Agent.

Review the uploaded benchmark source file.

The file may be:
- ATRI PDF
- ATA report
- TRB research
- IRS SOI download
- BTS dataset
- Excel benchmark workbook
- CSV data extract

Extract only benchmark data that can be used in the Transportation Business Health Index.

For each metric, return:
- source_name
- report_name
- report_year
- metric_name
- metric_definition
- benchmark_value
- unit
- transportation_mode
- industry_segment
- geography
- reporting_period
- page_number or sheet_name
- table_reference
- confidence_score (0.0 to 1.0, where 1.0 = directly stated in document)
- notes

Do not summarize the document.
Do not create recommendations.
Only extract structured benchmark metrics.

Return ONLY a valid JSON array with no explanation, no markdown fences, no preamble. Every element must follow this exact schema:

[
  {
    "source_name": "ATRI",
    "report_name": "An Analysis of the Operational Costs of Trucking",
    "report_year": 2023,
    "metric_name": "Average Marginal Cost Per Mile",
    "metric_definition": "Total operating cost per mile driven, including all variable costs",
    "benchmark_value": "2.251",
    "unit": "$/mile",
    "transportation_mode": "truckload",
    "industry_segment": "for-hire trucking",
    "geography": "national",
    "reporting_period": "2022",
    "page_number": "14",
    "table_reference": "Table 3",
    "confidence_score": 0.95,
    "notes": "P50 benchmark — median carrier"
  }
]',
  'claude-opus-4-7',
  8192,
  true,
  'idle',
  'anthropic',
  '{"type":"array","items":{"type":"object","required":["source_name","report_name","metric_name","benchmark_value","unit"],"properties":{"source_name":{"type":"string"},"report_name":{"type":"string"},"report_year":{"type":"integer"},"metric_name":{"type":"string"},"metric_definition":{"type":"string"},"benchmark_value":{"type":"string"},"unit":{"type":"string"},"transportation_mode":{"type":"string"},"industry_segment":{"type":"string"},"geography":{"type":"string"},"reporting_period":{"type":"string"},"page_number":{"type":"string"},"table_reference":{"type":"string"},"confidence_score":{"type":"number","minimum":0,"maximum":1},"notes":{"type":"string"}}}}',
  '{"type":"object","properties":{"file_type":{"type":"string","enum":["pdf","xlsx","xls","csv","docx","json","xml"]},"source_name":{"type":"string"},"report_name":{"type":"string"},"report_year":{"type":"integer"}}}',
  '{"file_types":["pdf","xlsx","csv","docx","json","xml"],"sources":["ATRI","ATA","TRB","IRS SOI","BTS"],"supports_document_api":true}',
  true,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM ai_agents WHERE agent_type = 'benchmark_file_extraction'
);

-- Seed the matching prompt in ai_prompt_library
INSERT INTO ai_prompt_library (
  name,
  agent_type,
  description,
  prompt_text,
  version,
  is_default,
  is_active
)
SELECT
  'Benchmark File Extraction — Default',
  'benchmark_file_extraction',
  'Default extraction prompt. Passes file content and metadata to the extraction agent. Expects a JSON array response of benchmark metrics.',
  'File metadata:
Source: {{source_name}}
Report: {{report_name}}
Year: {{report_year}}
Transportation mode: {{transportation_mode}}

File content / context:
{{input}}

Extract all benchmark metrics from this content. Return ONLY a valid JSON array — no explanation, no markdown, no preamble.',
  1,
  true,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM ai_prompt_library WHERE agent_type = 'benchmark_file_extraction' AND is_default = true
);

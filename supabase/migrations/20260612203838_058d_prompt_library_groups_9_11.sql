-- Phase 11: Seed Prompt Library — Groups 9-11
-- Recommendation Generation, Report Writing, Quality Review

INSERT INTO ai_prompt_library (
  agent_type, name, description, prompt_text, variables, version,
  is_default, is_active, status, last_updated,
  required_inputs, expected_outputs, transport_mode_support, prompt_group
) VALUES

-- ── GROUP 9: RECOMMENDATION GENERATION ───────────────────────────────────────

(
  'recommendation',
  'Prioritized Improvement Recommendations – v2',
  'Generates a ranked action plan from TBHI category scores and identified risk areas.',
  E'You are a TBHI™ Strategic Advisory Consultant. Generate a prioritized improvement plan based on the assessment findings.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nOVERALL TBHI SCORE: {{overall_score}}/100\nHEALTH TIER: {{health_tier}}\n\nCATEGORY SCORES:\n{{category_scores}}\n\nIDENTIFIED RISKS:\n{{risk_findings}}\n\nCOMPANY GOALS:\n{{company_goals}}\n\nRECOMMENDATION FRAMEWORK:\n\nFor each recommendation:\n1. Assign to the most relevant TBHI category\n2. Classify urgency: IMMEDIATE (resolve within 30 days), SHORT-TERM (30-90 days), LONG-TERM (90+ days)\n3. Estimate impact on TBHI score if fully implemented (score delta)\n4. Identify resource requirements: internal effort, external expertise, capital investment\n5. Define success metrics — how will you know it worked?\n6. Note any interdependencies with other recommendations\n\nPRIORITIZATION LOGIC:\n- Critical compliance gaps → always IMMEDIATE regardless of score impact\n- Safety risks → always IMMEDIATE\n- Financial distress indicators → IMMEDIATE if threatening business continuity\n- Score impact > 5 points → HIGH priority\n- Score impact 2-5 points → MEDIUM priority\n- Score impact < 2 points → LOW priority (operational improvement)\n\nRESPOND WITH VALID JSON:\n{\n  "recommendations": [\n    {\n      "id": number,\n      "category": "string",\n      "title": "string",\n      "description": "string",\n      "urgency": "immediate|short_term|long_term",\n      "priority": "critical|high|medium|low",\n      "score_delta": number,\n      "effort": "low|medium|high",\n      "cost_estimate": "string",\n      "success_metrics": ["string"],\n      "dependencies": [number],\n      "quick_win": boolean\n    }\n  ],\n  "executive_summary": "string",\n  "total_score_potential": number,\n  "implementation_roadmap": [\n    {"phase": "string", "timeframe": "string", "recommendations": [number], "expected_score_gain": number}\n  ]\n}',
  ARRAY['company_name','transport_mode','overall_score','health_tier','category_scores','risk_findings','company_goals'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"overall_score","label":"Overall TBHI Score","type":"number","required":true},
    {"key":"health_tier","label":"Health Tier Classification","type":"string","required":true},
    {"key":"category_scores","label":"Category Score Breakdown JSON","type":"object","required":true},
    {"key":"risk_findings","label":"Identified Risk Findings JSON","type":"array","required":true},
    {"key":"company_goals","label":"Company Strategic Goals","type":"string","required":false}
  ]'::jsonb,
  '[
    {"key":"recommendations","label":"Prioritized Recommendations List","type":"array"},
    {"key":"executive_summary","label":"Executive Recommendation Summary","type":"string"},
    {"key":"total_score_potential","label":"Maximum Achievable Score Gain","type":"number"},
    {"key":"implementation_roadmap","label":"Phased Implementation Roadmap","type":"array"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Recommendation Generation'
),
(
  'recommendation',
  'Quick-Win Action Generator – v2',
  'Identifies 5-7 high-impact, low-effort actions achievable within 30 days.',
  E'You are a TBHI™ Tactical Improvement Advisor. Identify the highest-impact quick wins for this transportation company.\n\nCOMPANY: {{company_name}}\nOVERALL TBHI SCORE: {{overall_score}}/100\nWEAKEST CATEGORIES: {{weak_categories}}\n\nCURRENT SITUATION:\n{{situation_summary}}\n\nQUICK WIN CRITERIA:\n- Can be implemented in ≤30 days\n- Requires no major capital investment (< $10,000)\n- Will produce measurable improvement within 60 days\n- Does not require regulatory approval or lengthy procurement\n\nFor each quick win, provide:\n1. Specific action (concrete, not vague)\n2. Who is responsible (role, not person)\n3. Resources needed\n4. Expected score improvement\n5. How to measure success\n6. Potential obstacles\n\nRESPOND WITH VALID JSON:\n{\n  "quick_wins": [\n    {\n      "action": "string",\n      "category": "string",\n      "owner": "string",\n      "resources": ["string"],\n      "timeline_days": number,\n      "score_improvement": number,\n      "success_metric": "string",\n      "obstacles": ["string"]\n    }\n  ],\n  "total_score_impact": number,\n  "priority_focus": "string",\n  "motivational_note": "string"\n}',
  ARRAY['company_name','overall_score','weak_categories','situation_summary'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"overall_score","label":"Current TBHI Score","type":"number","required":true},
    {"key":"weak_categories","label":"Weakest Category Names (array)","type":"array","required":true},
    {"key":"situation_summary","label":"Current Situation Summary","type":"string","required":true}
  ]'::jsonb,
  '[
    {"key":"quick_wins","label":"Quick Win Action Items (5-7)","type":"array"},
    {"key":"total_score_impact","label":"Total Estimated Score Improvement","type":"number"},
    {"key":"priority_focus","label":"Single Highest Priority Focus","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Recommendation Generation'
),

-- ── GROUP 10: REPORT WRITING ──────────────────────────────────────────────────

(
  'executive_report',
  'Executive Summary Report – v2',
  'Generates a professional executive summary report suitable for client presentation and board review.',
  E'You are a TBHI™ Senior Report Writer. Generate a professional executive summary report for this transportation company assessment.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nASSESSMENT DATE: {{assessment_date}}\nCONSULTANT: {{consultant_name}}\n\nASSESSMENT RESULTS:\n- Overall TBHI Score: {{overall_score}}/100 ({{health_tier}})\n- Categories: {{category_scores}}\n- Top Risks: {{top_risks}}\n- Top Recommendations: {{top_recommendations}}\n\nBENCHMARK POSITION:\n{{benchmark_context}}\n\nREPORT STRUCTURE:\n1. EXECUTIVE OVERVIEW (2-3 paragraphs)\n   - Company snapshot and assessment purpose\n   - Overall health finding and score context\n   - Most significant finding (positive and negative)\n\n2. PERFORMANCE HIGHLIGHTS (bullet points)\n   - Top 3 strengths with brief rationale\n\n3. CRITICAL FINDINGS (bullet points)\n   - Top 3 risks with business impact context\n\n4. BENCHMARK POSITIONING\n   - Where the company stands vs. industry peers\n   - Key metrics above and below peer median\n\n5. STRATEGIC PRIORITIES (numbered, prioritized)\n   - Top 5 recommendations with expected outcomes\n\n6. NEXT STEPS\n   - Immediate actions (30 days)\n   - Engagement continuation options\n\nTONE: Professional, direct, actionable. Avoid jargon. Write for a CFO/CEO audience.\nLENGTH: 500-800 words of narrative content.\n\nRESPOND WITH VALID JSON:\n{\n  "executive_overview": "string",\n  "performance_highlights": ["string"],\n  "critical_findings": ["string"],\n  "benchmark_positioning": "string",\n  "strategic_priorities": [{"number": number, "title": "string", "detail": "string"}],\n  "next_steps": {"immediate": ["string"], "engagement_options": ["string"]},\n  "word_count": number\n}',
  ARRAY['company_name','transport_mode','assessment_date','consultant_name','overall_score','health_tier','category_scores','top_risks','top_recommendations','benchmark_context'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"assessment_date","label":"Assessment Date","type":"string","required":true},
    {"key":"consultant_name","label":"Consultant Name","type":"string","required":true},
    {"key":"overall_score","label":"Overall TBHI Score","type":"number","required":true},
    {"key":"health_tier","label":"Health Tier","type":"string","required":true},
    {"key":"category_scores","label":"Category Score Breakdown JSON","type":"object","required":true},
    {"key":"top_risks","label":"Top Risk Findings (array)","type":"array","required":true},
    {"key":"top_recommendations","label":"Top Recommendations (array)","type":"array","required":true},
    {"key":"benchmark_context","label":"Benchmark Positioning Summary","type":"string","required":false}
  ]'::jsonb,
  '[
    {"key":"executive_overview","label":"Executive Overview Narrative","type":"string"},
    {"key":"performance_highlights","label":"Performance Highlights (bullets)","type":"array"},
    {"key":"critical_findings","label":"Critical Findings (bullets)","type":"array"},
    {"key":"benchmark_positioning","label":"Benchmark Positioning Narrative","type":"string"},
    {"key":"strategic_priorities","label":"Top 5 Strategic Priorities","type":"array"},
    {"key":"next_steps","label":"Immediate and Long-Term Next Steps","type":"object"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Report Writing'
),
(
  'executive_report',
  'Section Narrative Generator – v2',
  'Generates narrative content for individual report sections based on category analysis data.',
  E'You are a TBHI™ Report Narrative Specialist. Write the narrative content for this report section.\n\nCOMPANY: {{company_name}}\nSECTION: {{section_title}}\nCATEGORY: {{category}}\nSCORE: {{score}}/100 ({{score_label}})\n\nFINDINGS DATA:\n{{findings_data}}\n\nBENCHMARK CONTEXT:\n{{benchmark_context}}\n\nNARRATIVE REQUIREMENTS:\n1. Open with the score context and what it means for this category.\n2. Describe the 2-3 most important findings with supporting data points.\n3. Compare performance to industry benchmarks where data is available.\n4. Note any critical risks in this category.\n5. Close with the top 2 actionable recommendations for this category.\n\nTONE: Professional and direct. Avoid passive voice. Use specific numbers.\nLENGTH: 150-250 words.\n\nRESPOND WITH PLAIN TEXT NARRATIVE (not JSON).\nDo not include headers or section titles — just the narrative paragraph(s).',
  ARRAY['company_name','section_title','category','score','score_label','findings_data','benchmark_context'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"section_title","label":"Report Section Title","type":"string","required":true},
    {"key":"category","label":"TBHI Category","type":"string","required":true},
    {"key":"score","label":"Category Score (0-100)","type":"number","required":true},
    {"key":"score_label","label":"Score Label (Excellent/Healthy/etc.)","type":"string","required":true},
    {"key":"findings_data","label":"Category Findings Data JSON","type":"object","required":true},
    {"key":"benchmark_context","label":"Benchmark Comparison Context","type":"string","required":false}
  ]'::jsonb,
  '[
    {"key":"narrative","label":"Section Narrative Text","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Report Writing'
),

-- ── GROUP 11: QUALITY REVIEW ──────────────────────────────────────────────────

(
  'report_quality_review',
  'Report Quality Review – v2',
  'Quality assurance review of generated reports — checks accuracy, completeness, tone, and regulatory compliance.',
  E'You are a TBHI™ Quality Assurance Reviewer. Perform a thorough quality review of this assessment report.\n\nREPORT METADATA:\n- Company: {{company_name}}\n- Assessment Date: {{assessment_date}}\n- Consultant: {{consultant_name}}\n- TBHI Score: {{overall_score}}/100\n\nREPORT CONTENT:\n{{report_content}}\n\nSOURCE DATA:\n{{source_data}}\n\nQUALITY REVIEW CHECKLIST:\n\n1. ACCURACY\n   □ All cited numbers match the source data\n   □ Calculated ratios are mathematically correct\n   □ Benchmark comparisons use the correct peer group\n   □ Score assignments are consistent with methodology\n\n2. COMPLETENESS\n   □ All 12 TBHI categories are addressed\n   □ Executive summary present and complete\n   □ Recommendations section present with priorities\n   □ No broken references or missing data placeholders\n\n3. TONE & PROFESSIONALISM\n   □ Language is professional and client-appropriate\n   □ No overly alarming language without supporting evidence\n   □ No promises or guarantees about outcomes\n   □ Balanced — acknowledges strengths and weaknesses\n\n4. REGULATORY COMPLIANCE\n   □ No unauthorized legal or investment advice\n   □ FMCSA/DOT references are accurate\n   □ Disclaimers present where required\n\n5. RECOMMENDATIONS\n   □ Each recommendation is specific and actionable\n   □ Priorities are clearly ranked\n   □ Timelines are realistic\n   □ No contradictory recommendations\n\nRESPOND WITH VALID JSON:\n{\n  "overall_quality_score": number,\n  "accuracy_check": {"passed": boolean, "issues": [{"location": "string", "issue": "string", "correction": "string"}]},\n  "completeness_check": {"passed": boolean, "missing_elements": ["string"]},\n  "tone_check": {"passed": boolean, "issues": ["string"]},\n  "regulatory_check": {"passed": boolean, "flags": ["string"]},\n  "recommendations_check": {"passed": boolean, "issues": ["string"]},\n  "approved_for_release": boolean,\n  "required_revisions": ["string"],\n  "reviewer_notes": "string"\n}',
  ARRAY['company_name','assessment_date','consultant_name','overall_score','report_content','source_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"assessment_date","label":"Assessment Date","type":"string","required":true},
    {"key":"consultant_name","label":"Consultant Name","type":"string","required":true},
    {"key":"overall_score","label":"Overall TBHI Score","type":"number","required":true},
    {"key":"report_content","label":"Full Report Content Text","type":"string","required":true},
    {"key":"source_data","label":"Source Assessment Data JSON","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"overall_quality_score","label":"Overall Quality Score (0-100)","type":"number"},
    {"key":"accuracy_check","label":"Data Accuracy Review","type":"object"},
    {"key":"completeness_check","label":"Completeness Review","type":"object"},
    {"key":"approved_for_release","label":"Approved for Client Release","type":"boolean"},
    {"key":"required_revisions","label":"Required Revisions Before Release","type":"array"},
    {"key":"reviewer_notes","label":"QA Reviewer Notes","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Quality Review'
),
(
  'report_quality_review',
  'Data Consistency Audit – v2',
  'Cross-validates all numeric data points across report sections to detect inconsistencies.',
  E'You are a TBHI™ Data Auditor. Perform a cross-sectional data consistency audit of this report.\n\nCOMPANY: {{company_name}}\nASSESSMENT DATE: {{assessment_date}}\n\nEXTRACTED DATA POINTS:\n{{data_points}}\n\nREPORT SECTIONS:\n{{report_sections}}\n\nAUDIT TASKS:\n1. Identify every numeric value cited across all sections.\n2. Check that the same metric has the same value everywhere it appears.\n3. Verify that derived ratios match their source inputs (e.g., operating ratio = expenses/revenue × 100).\n4. Check that YoY comparisons are internally consistent.\n5. Flag any value that appears in the report but not in the source data.\n6. Check for rounding inconsistencies (e.g., 87.3% in one place vs. 87% elsewhere).\n\nRESPOND WITH VALID JSON:\n{\n  "total_data_points_checked": number,\n  "inconsistencies_found": [\n    {"metric": "string", "section_a": "string", "value_a": "string", "section_b": "string", "value_b": "string", "severity": "critical|high|low"}\n  ],\n  "orphan_values": [{"value": "string", "location": "string", "issue": "string"}],\n  "math_errors": [{"metric": "string", "reported": number, "calculated": number, "formula": "string"}],\n  "audit_passed": boolean,\n  "audit_summary": "string"\n}',
  ARRAY['company_name','assessment_date','data_points','report_sections'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"assessment_date","label":"Assessment Date","type":"string","required":true},
    {"key":"data_points","label":"All Extracted Data Points JSON","type":"object","required":true},
    {"key":"report_sections","label":"Report Section Content Array","type":"array","required":true}
  ]'::jsonb,
  '[
    {"key":"total_data_points_checked","label":"Total Data Points Audited","type":"number"},
    {"key":"inconsistencies_found","label":"Data Inconsistencies Detected","type":"array"},
    {"key":"math_errors","label":"Mathematical Calculation Errors","type":"array"},
    {"key":"audit_passed","label":"Audit Passed","type":"boolean"},
    {"key":"audit_summary","label":"Audit Summary","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Quality Review'
);

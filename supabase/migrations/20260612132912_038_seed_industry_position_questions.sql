-- ═══════════════════════════════════════════════════════════════════════════════
-- MIGRATION 038 — Seed Section 15: Industry Position
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT INTO question_bank (
  id, section_id, question_text, question_type, category, subcategory,
  applies_to_all_modes, options, validation, help_text,
  scoring_weight, sort_order, is_active,
  assessment_type, transportation_mode, scoring_enabled,
  related_metric, related_document_type
) VALUES

-- Years in business / stability
('b1000000-0015-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000015',
 'How long have you been operating under your current business name / brand?', 'radio', 'industry_position', 'brand_stability',
 true,
 '[{"value":"under_2yr","label":"Under 2 years"},{"value":"2_5yr","label":"2–5 years"},{"value":"5_10yr","label":"5–10 years"},{"value":"10_20yr","label":"10–20 years"},{"value":"over_20yr","label":"Over 20 years"}]',
 '{"required":true}',
 'Longevity signals stability, customer trust, and operational resilience.',
 0.10, 1, true, 'health_check', 'all', true, 'brand_tenure', NULL),

-- Competitive differentiation
('b1000000-0015-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000015',
 'What is your primary competitive differentiator?', 'radio', 'industry_position', 'differentiation',
 true,
 '[{"value":"price","label":"Price — we are the lowest-cost option"},{"value":"service","label":"Service quality — we outperform on reliability"},{"value":"specialization","label":"Specialization — we serve a niche others cannot"},{"value":"relationships","label":"Relationships — long-term customer and carrier trust"},{"value":"technology","label":"Technology — superior visibility and automation"},{"value":"speed","label":"Speed — fastest transit times"},{"value":"compliance","label":"Compliance record — safety and regulatory excellence"}]',
 '{"required":true}',
 'Clear differentiation drives pricing power and customer retention.',
 0.15, 2, true, 'health_check', 'all', true, 'competitive_differentiator', NULL),

-- Market share awareness
('b1000000-0015-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000015',
 'How would you describe your market share in your primary service area?', 'radio', 'industry_position', 'market_share',
 true,
 '[{"value":"dominant","label":"Market leader — one of the top 3 providers"},{"value":"significant","label":"Significant player — well known in the market"},{"value":"established","label":"Established — stable presence with loyal customers"},{"value":"emerging","label":"Emerging — growing but not yet a major player"},{"value":"unknown","label":"Unknown — we have not assessed our market position"}]',
 '{"required":true}',
 'Market share awareness drives strategic planning and competitive response.',
 0.10, 3, true, 'health_check', 'all', true, 'market_share_position', NULL),

-- Customer vertical diversification
('b1000000-0015-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000015',
 'How diversified is your customer base across industry verticals?', 'radio', 'industry_position', 'vertical_diversification',
 true,
 '[{"value":"single_vertical","label":"Single vertical — all customers are in one industry"},{"value":"few_verticals","label":"2–3 verticals"},{"value":"diversified","label":"Diversified — 4+ verticals with no dominant one"},{"value":"highly_diversified","label":"Highly diversified — well-spread across 6+ verticals"}]',
 '{"required":true}',
 'Vertical diversification reduces economic cycle risk.',
 0.10, 4, true, 'health_check', 'all', true, 'vertical_diversification', NULL),

-- Geographic expansion
('b1000000-0015-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000015',
 'Over the last 3 years, has your geographic footprint expanded, contracted, or stayed the same?', 'radio', 'industry_position', 'geographic_growth',
 true,
 '[{"value":"significantly_expanded","label":"Significantly expanded — entered new regions or national"},{"value":"moderately_expanded","label":"Moderately expanded — added new lanes / markets"},{"value":"stable","label":"Stable — same primary service area"},{"value":"contracted","label":"Contracted — reduced coverage area"}]',
 NULL,
 'Geographic expansion signals growth capacity and competitive reach.',
 0.10, 5, true, 'health_check', 'all', true, 'geographic_expansion_trend', NULL),

-- Awards and recognition
('b1000000-0015-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000015',
 'Has your company received any industry awards, certifications, or formal recognition in the last 3 years?', 'boolean', 'industry_position', 'recognition',
 true, NULL, NULL,
 'Awards and certifications signal quality, safety, or innovation leadership.',
 0.05, 6, true, 'health_check', 'all', true, 'industry_recognition', NULL),

-- Certification types
('b1000000-0015-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000015',
 'Which certifications or designations does your company hold?', 'multiselect', 'industry_position', 'certifications',
 true,
 '[{"value":"iso_9001","label":"ISO 9001 (Quality Management)"},{"value":"iso_45001","label":"ISO 45001 (Safety)"},{"value":"smartway","label":"SmartWay (EPA)"},{"value":"c_tpat","label":"C-TPAT (Customs-Trade Partnership)"},{"value":"tsa_hazmat","label":"TSA Hazmat Endorsement"},{"value":"tanker_endorsement","label":"Tanker Endorsement"},{"value":"minority_owned","label":"Minority / Women-Owned Business Certification"},{"value":"small_business","label":"Small Business Certification"},{"value":"carrier_of_choice","label":"Carrier of Choice Award"},{"value":"none","label":"None currently"}]',
 NULL,
 'Select all that apply.',
 0.05, 7, true, 'health_check', 'all', false, 'held_certifications', NULL),

-- Reputation management
('b1000000-0015-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000015',
 'How do new customers primarily find or choose your company?', 'radio', 'industry_position', 'brand_reach',
 true,
 '[{"value":"referrals","label":"Word-of-mouth / referrals"},{"value":"broker_relationships","label":"Freight broker relationships"},{"value":"direct_sales","label":"Direct outbound sales"},{"value":"inbound_digital","label":"Website / digital marketing"},{"value":"repeat_business","label":"Primarily repeat business"},{"value":"carrier_networks","label":"Carrier networks / load boards"},{"value":"mixed","label":"Mix of multiple channels"}]',
 '{"required":true}',
 'Acquisition channel diversity indicates sustainable growth capacity.',
 0.10, 8, true, 'health_check', 'all', true, 'customer_acquisition_channel', NULL),

-- Online presence
('b1000000-0015-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000015',
 'How would you rate your company''s digital presence (website, online reviews, LinkedIn)?', 'radio', 'industry_position', 'digital_presence',
 true,
 '[{"value":"none","label":"No online presence"},{"value":"basic","label":"Basic — website exists but rarely updated"},{"value":"moderate","label":"Moderate — professional website with some reviews"},{"value":"strong","label":"Strong — active online presence, positive reviews"},{"value":"excellent","label":"Excellent — thought leadership content, strong ratings"}]',
 NULL,
 'Digital presence increasingly drives carrier and customer selection decisions.',
 0.05, 9, true, 'health_check', 'all', true, 'digital_presence_level', NULL),

-- Competitive threats awareness
('b1000000-0015-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000015',
 'How would you characterize the competitive pressure in your market right now?', 'radio', 'industry_position', 'competitive_environment',
 true,
 '[{"value":"low","label":"Low — limited direct competition in our lanes / niche"},{"value":"moderate","label":"Moderate — competitive but manageable"},{"value":"high","label":"High — significant price and service pressure"},{"value":"intense","label":"Intense — commoditized market with frequent undercutting"}]',
 '{"required":true}',
 'Understanding competitive intensity shapes pricing and differentiation strategy.',
 0.10, 10, true, 'health_check', 'all', true, 'competitive_pressure', NULL),

-- Carrier scorecards
('b1000000-0015-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000015',
 'Do major shippers or brokers provide you with formal carrier scorecards?', 'radio', 'industry_position', 'carrier_ratings',
 true,
 '[{"value":"yes_multiple","label":"Yes — from multiple shippers / brokers"},{"value":"yes_one","label":"Yes — from one shipper or broker"},{"value":"no_offered","label":"No — but we have been offered them"},{"value":"no_never","label":"No — we have never received one"}]',
 NULL,
 'Carrier scorecards from shippers provide external validation of your performance.',
 0.10, 11, true, 'health_check', 'all', true, 'carrier_scorecard_status', NULL),

-- Succession / exit strategy
('b1000000-0015-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000015',
 'What is your long-term vision for the business?', 'radio', 'industry_position', 'strategic_exit',
 true,
 '[{"value":"grow_and_hold","label":"Grow and hold — long-term family or management-owned"},{"value":"scale_to_sell","label":"Scale to sell — building toward an eventual transaction"},{"value":"franchise_expand","label":"Franchise or expand into new markets"},{"value":"employee_ownership","label":"Transition to employee ownership (ESOP)"},{"value":"undecided","label":"Undecided / no formal plan"}]',
 NULL,
 'Long-term vision shapes current investment, talent, and operational decisions.',
 0.10, 12, true, 'health_check', 'all', false, 'long_term_vision', NULL)

ON CONFLICT (id) DO NOTHING;

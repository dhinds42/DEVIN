INSERT INTO fmcsa_import_profiles
  (source_name, dataset_name, file_pattern, expected_columns_json, dataset_type, transportation_mode, tbhi_category, import_priority)
VALUES
  (
    'FMCSA',
    'Crash Dataset',
    'FMCSA_Crash_*',
    '["DOT_NUMBER","REPORT_STATE","REPORT_NUMBER","REPORT_DATE","FATALITIES","INJURIES","TOW_AWAY","HAZMAT_RELEASED","NOT_PREVENTABLE","CITATION_ISSUED_DESC","LIGHT_CONDITION_DESC","WEATHER_CONDITION_DESC","ROAD_SURFACE_CONDITION_DESC","TIME_WEIGHT","SEVERITY_WEIGHT","VEHICLE_LICENSE_STATE","VEHICLE_ID_NUMBER"]',
    'crash',
    'Trucking',
    'Safety Research',
    1
  ),
  (
    'FMCSA',
    'BASIC / SMS Inspection Measure',
    'FMCSA_BASIC_*',
    '["DOT_NUMBER","VEH_MAINT_AC","VEH_MAINT_MEASURE","CONTR_SUBST_AC","CONTR_SUBST_MEASURE","DRIV_FIT_AC","DRIV_FIT_MEASURE","HOS_DRIV_AC","HOS_DRIV_MEASURE","UNSAFE_DRIV_AC","UNSAFE_DRIV_MEASURE","INSP_TOTAL","DRIVER_INSP_TOTAL","VEHICLE_INSP_TOTAL","DRIVER_OOS_INSP_TOTAL","VEHICLE_OOS_INSP_TOTAL","HOS_DRIV_INSP_W_VIOL","UNSAFE_DRIV_INSP_W_VIOL","DRIV_FIT_INSP_W_VIOL","CONTR_SUBST_INSP_W_VIOL","VEH_MAINT_INSP_W_VIOL"]',
    'basic_measure',
    'Trucking',
    'Safety Research',
    2
  ),
  (
    'FMCSA',
    'Carrier Inspection Summary',
    'FMCSA_Carrier_*',
    '["DOT_NUMBER","INSP_TOTAL","DRIVER_INSP_TOTAL","VEHICLE_INSP_TOTAL","DRIVER_OOS_INSP_TOTAL","VEHICLE_OOS_INSP_TOTAL"]',
    'inspection_summary',
    'Trucking',
    'Safety Research',
    3
  ),
  (
    'FMCSA',
    'Violation and Safety Performance',
    'FMCSA_Violation_*',
    '["DOT_NUMBER","HOS_DRIV_INSP_W_VIOL","UNSAFE_DRIV_INSP_W_VIOL","DRIV_FIT_INSP_W_VIOL","CONTR_SUBST_INSP_W_VIOL","VEH_MAINT_INSP_W_VIOL","DRIVER_INSP_TOTAL","VEHICLE_INSP_TOTAL"]',
    'violation_safety',
    'Trucking',
    'Compliance Research',
    4
  )
ON CONFLICT DO NOTHING;

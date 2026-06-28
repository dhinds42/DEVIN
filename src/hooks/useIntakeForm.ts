import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  INTAKE_SECTIONS,
  isSectionComplete,
  type FormData,
  type SectionData,
  type FieldValue,
} from '../pages/assessment/intakeDefinitions';
import { calculateTBHIScore, buildScoreInsertRows } from '../services/scoringEngine';
import type { TransportationMode } from '../types';

interface UseIntakeFormReturn {
  intakeId: string | null;
  formData: FormData;
  currentSection: string;
  completedSections: string[];
  saving: boolean;
  loading: boolean;
  lastSaved: Date | null;
  error: string | null;
  updateField: (sectionKey: string, fieldId: string, value: FieldValue) => void;
  navigateToSection: (key: string) => void;
  submitIntake: () => Promise<void>;
}

export function useIntakeForm(intakeId: string): UseIntakeFormReturn {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormData>({});
  const [currentSection, setCurrentSection] = useState(INTAKE_SECTIONS[0].key);
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const latestFormData = useRef<FormData>({});
  const latestSection = useRef(INTAKE_SECTIONS[0].key);

  // Load existing intake
  useEffect(() => {
    if (!intakeId) return;
    setLoading(true);
    supabase
      .from('intake_submissions')
      .select('*')
      .eq('id', intakeId)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data) {
          setError('Could not load intake. Please try again.');
        } else {
          const sd = (data.section_data as FormData) || {};
          setFormData(sd);
          latestFormData.current = sd;
          setCurrentSection(data.current_section || INTAKE_SECTIONS[0].key);
          latestSection.current = data.current_section || INTAKE_SECTIONS[0].key;
          setCompletedSections(data.completed_sections || []);
          if (data.last_saved_at) setLastSaved(new Date(data.last_saved_at));
        }
        setLoading(false);
      });
  }, [intakeId]);

  const saveToDb = useCallback(async (data: FormData, sectionKey: string) => {
    if (!intakeId) return;
    setSaving(true);
    const completed = INTAKE_SECTIONS
      .filter(s => isSectionComplete(s, (data[s.key] || {}) as SectionData))
      .map(s => s.key);

    const { error: err } = await supabase
      .from('intake_submissions')
      .update({
        section_data: data,
        completed_sections: completed,
        current_section: sectionKey,
        status: 'in_progress',
        last_saved_at: new Date().toISOString(),
      })
      .eq('id', intakeId);

    if (!err) {
      setCompletedSections(completed);
      setLastSaved(new Date());
    }
    setSaving(false);
  }, [intakeId]);

  const updateField = useCallback((sectionKey: string, fieldId: string, value: FieldValue) => {
    setFormData(prev => {
      const next: FormData = {
        ...prev,
        [sectionKey]: { ...(prev[sectionKey] || {}), [fieldId]: value },
      };
      latestFormData.current = next;
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveToDb(latestFormData.current, latestSection.current);
      }, 1500);
      return next;
    });
  }, [saveToDb]);

  const navigateToSection = useCallback((key: string) => {
    setCurrentSection(key);
    latestSection.current = key;
    clearTimeout(saveTimerRef.current);
    saveToDb(latestFormData.current, key);
  }, [saveToDb]);

  const submitIntake = useCallback(async () => {
    if (!intakeId || !profile?.organization_id) return;

    // Force-save current state
    clearTimeout(saveTimerRef.current);
    await saveToDb(latestFormData.current, latestSection.current);

    // Create assessment record
    const companySection = latestFormData.current['company_profile'] || {};
    const { data: intakeRow } = await supabase
      .from('intake_submissions')
      .select('transportation_mode')
      .eq('id', intakeId)
      .single();

    const { data: assessment, error: aErr } = await supabase
      .from('assessments')
      .insert({
        organization_id: profile.organization_id,
        status: 'in_progress',
        transportation_mode: intakeRow?.transportation_mode,
        category_scores: {},
        started_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (aErr || !assessment) {
      setError('Failed to create assessment. Please try again.');
      return;
    }

    // Link intake to assessment and mark submitted
    await supabase
      .from('intake_submissions')
      .update({
        assessment_id: assessment.id,
        status: 'submitted',
        submitted_at: new Date().toISOString(),
      })
      .eq('id', intakeId);

    // Auto-compute TBHI score
    try {
      const scoreResult = calculateTBHIScore(latestFormData.current);
      const rows = buildScoreInsertRows(scoreResult, assessment.id, profile.organization_id);
      await supabase.from('tbhi_scores').insert(rows);
      await supabase.from('assessments').update({ overall_score: scoreResult.overallScore }).eq('id', assessment.id);
    } catch (_) {
      // Non-fatal — score can be recomputed from the report page
    }

    navigate('/assessments', { state: { submitted: true, assessmentId: assessment.id } });
  }, [intakeId, profile, saveToDb, navigate]);

  return {
    intakeId,
    formData,
    currentSection,
    completedSections,
    saving,
    loading,
    lastSaved,
    error,
    updateField,
    navigateToSection,
    submitIntake,
  };
}

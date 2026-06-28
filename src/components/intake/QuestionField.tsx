import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import {
  shouldShowQuestion,
  type IntakeQuestion,
  type SectionData,
  type FieldValue,
} from '../../pages/assessment/intakeDefinitions';

interface QuestionFieldProps {
  question: IntakeQuestion;
  value: FieldValue;
  sectionData: SectionData;
  onChange: (id: string, value: FieldValue) => void;
}

// Extracted so useState is always called unconditionally within this component.
function SelectField({ question, value, set }: {
  question: IntakeQuestion;
  value: FieldValue;
  set: (v: FieldValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const opts = question.options || [];
  const selected = opts.find(o => o.value === value);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(p => !p)}
        className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-sm transition-all ${
          value
            ? 'border-navy-300 bg-white text-navy-900'
            : 'border-navy-200 bg-white text-navy-400'
        } hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400`}
      >
        <span>{selected?.label || question.placeholder || 'Select…'}</span>
        {open ? <ChevronUp size={16} className="text-navy-400" /> : <ChevronDown size={16} className="text-navy-400" />}
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-navy-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
          {opts.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { set(opt.value); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-sm hover:bg-navy-50 transition-colors flex items-center gap-2 ${
                value === opt.value ? 'text-primary-700 font-semibold' : 'text-navy-700'
              }`}
            >
              {value === opt.value && <Check size={14} className="text-primary-500 flex-shrink-0" />}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function QuestionField({ question, value, sectionData, onChange }: QuestionFieldProps) {
  if (!shouldShowQuestion(question, sectionData)) return null;

  const set = (v: FieldValue) => onChange(question.id, v);

  const labelEl = (
    <div className="mb-2">
      <label className="block text-sm font-semibold text-navy-800">
        {question.label}
        {question.required && <span className="text-error-500 ml-1">*</span>}
      </label>
      {question.hint && <p className="text-xs text-navy-400 mt-0.5">{question.hint}</p>}
    </div>
  );

  // ── Boolean (Yes / No) ──────────────────────────────────────────────────────
  if (question.type === 'boolean') {
    const bVal = value as boolean | undefined;
    return (
      <div>
        {labelEl}
        <div className="flex gap-3">
          {[{ v: true, label: 'Yes' }, { v: false, label: 'No' }].map(opt => (
            <button
              key={String(opt.v)}
              type="button"
              onClick={() => set(opt.v)}
              className={`flex-1 py-3 rounded-lg border-2 font-semibold text-sm transition-all ${
                bVal === opt.v
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Radio (card style) ──────────────────────────────────────────────────────
  if (question.type === 'radio') {
    const opts = question.options || [];
    const isWide = opts.length >= 5;
    return (
      <div>
        {labelEl}
        <div className={`grid gap-2 ${isWide ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {opts.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set(opt.value)}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 text-sm font-medium text-left transition-all ${
                value === opt.value
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-navy-200 bg-white text-navy-700 hover:border-navy-300'
              }`}
            >
              <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                value === opt.value ? 'border-primary-500' : 'border-navy-300'
              }`}>
                {value === opt.value && (
                  <span className="w-2 h-2 rounded-full bg-primary-500" />
                )}
              </span>
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Select (dropdown) ──────────────────────────────────────────────────────
  if (question.type === 'select') {
    return (
      <div>
        {labelEl}
        <SelectField question={question} value={value} set={set} />
      </div>
    );
  }

  // ── Multiselect (checkboxes) ────────────────────────────────────────────────
  if (question.type === 'multiselect') {
    const current = (value as string[]) || [];
    const toggle = (v: string) => {
      const next = current.includes(v) ? current.filter(x => x !== v) : [...current, v];
      set(next);
    };
    return (
      <div>
        {labelEl}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(question.options || []).map(opt => {
            const checked = current.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggle(opt.value)}
                className={`flex items-center gap-3 p-3 rounded-lg border-2 text-sm font-medium text-left transition-all ${
                  checked
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-navy-200 bg-white text-navy-700 hover:border-navy-300'
                }`}
              >
                <span className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center ${
                  checked ? 'bg-primary-500 border-primary-500' : 'border-navy-300'
                }`}>
                  {checked && <Check size={11} className="text-white" strokeWidth={3} />}
                </span>
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Slider ─────────────────────────────────────────────────────────────────
  if (question.type === 'slider') {
    const num = typeof value === 'number' ? value : (question.min ?? 0);
    const min = question.min ?? 0;
    const max = question.max ?? 100;
    const pct = ((num - min) / (max - min)) * 100;
    return (
      <div>
        {labelEl}
        <div className="flex items-center gap-4">
          <input
            type="range"
            min={min}
            max={max}
            step={question.step ?? 1}
            value={num}
            onChange={e => set(Number(e.target.value))}
            className="flex-1 accent-primary-600"
          />
          <span className="w-12 text-center text-lg font-bold text-primary-700 tabular-nums">{num}</span>
        </div>
        <div className="flex justify-between text-xs text-navy-400 mt-1">
          <span>{min}</span>
          <div className="h-1.5 flex-1 mx-2 bg-navy-100 rounded-full relative">
            <div className="absolute inset-y-0 left-0 bg-primary-400 rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <span>{max}</span>
        </div>
      </div>
    );
  }

  // ── Number / Currency / Percentage ─────────────────────────────────────────
  if (['number', 'currency', 'percentage'].includes(question.type)) {
    const prefix = question.type === 'currency' ? '$' : undefined;
    const suffix = question.type === 'percentage' ? '%' : question.unit;
    return (
      <div>
        {labelEl}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-4 text-navy-500 font-medium select-none">{prefix}</span>
          )}
          <input
            type="number"
            min={question.min}
            max={question.max}
            step={question.step ?? (question.type === 'percentage' ? 0.1 : 1)}
            value={typeof value === 'number' ? value : ''}
            placeholder={question.placeholder || ''}
            onChange={e => set(e.target.value === '' ? null : Number(e.target.value))}
            className={`input-field tabular-nums ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-10' : ''}`}
          />
          {suffix && (
            <span className="absolute right-4 text-navy-500 font-medium select-none">{suffix}</span>
          )}
        </div>
      </div>
    );
  }

  // ── Textarea ───────────────────────────────────────────────────────────────
  if (question.type === 'textarea') {
    return (
      <div>
        {labelEl}
        <textarea
          rows={4}
          value={(value as string) || ''}
          placeholder={question.placeholder || ''}
          onChange={e => set(e.target.value)}
          className="input-field resize-none"
        />
      </div>
    );
  }

  // ── Text (default) ─────────────────────────────────────────────────────────
  return (
    <div>
      {labelEl}
      <input
        type="text"
        value={(value as string) || ''}
        placeholder={question.placeholder || ''}
        onChange={e => set(e.target.value)}
        className="input-field"
      />
    </div>
  );
}

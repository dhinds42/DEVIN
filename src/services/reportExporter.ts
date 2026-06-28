import * as XLSX from 'xlsx';

interface ReportData {
  title?: string;
  report_type?: string;
  organization_name?: string;
  transportation_mode?: string;
  generated_at?: string;
  executive_summary?: {
    headline?: string;
    statement?: string;
    overall_health_statement?: string;
    key_findings?: string[];
    key_strengths?: string[];
    critical_concerns?: string[];
    financial_impact?: string;
    financial_impact_estimate?: string;
  };
  key_metrics?: { label: string; value: string; context?: string; status?: string }[];
  category_scores?: { label: string; score: number; risk_level: string; summary?: string }[];
  risk_items?: { rank: number; title: string; severity: string; description: string; mitigation: string }[];
  top_risks?: { rank: number; title: string; category: string; severity: string; description: string; potential_impact: string; mitigation: string }[];
  recommendations?: { rank: number; action: string; category?: string; timeline?: string; owner?: string; expected_impact?: string; effort?: string }[];
  priority_recommendations?: { rank: number; category: string; action: string; estimated_impact: string; timeframe: string; effort: string; roi_estimate?: string }[];
  sections?: { id: string; title: string; summary: string; items: { type: string; text: string; status?: string; detail?: string }[] }[];
  confidence_score?: number;
}

// ── PDF: print with clean stylesheet ────────────────────────────────────────

export function exportPDF(title: string) {
  const style = document.createElement('style');
  style.id = '__report-print-style';
  style.textContent = `
    @media print {
      body > *:not(#root) { display: none !important; }
      nav, aside, header > *:not(h1), [role="navigation"],
      .no-print, button { display: none !important; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      @page { margin: 1in; size: letter; }
    }
  `;
  document.head.appendChild(style);
  document.title = title;
  window.print();
  setTimeout(() => {
    const el = document.getElementById('__report-print-style');
    if (el) el.remove();
  }, 1000);
}

// ── Word: HTML blob download ─────────────────────────────────────────────────

export function exportWord(data: ReportData, title: string) {
  const esc = (s: string) => s?.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') ?? '';
  const sev = (s: string) => ({ critical: '#dc2626', high: '#ea580c', medium: '#d97706', low: '#16a34a', good: '#059669', warning: '#d97706', neutral: '#64748b' }[s] ?? '#64748b');

  const execSection = data.executive_summary;
  const findings = execSection?.key_findings ?? execSection?.key_strengths ?? [];
  const concerns = execSection?.critical_concerns ?? [];

  let html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1e293b; margin: 1in; }
  h1 { font-size: 20pt; color: #1d4ed8; border-bottom: 2pt solid #1d4ed8; padding-bottom: 6pt; }
  h2 { font-size: 14pt; color: #1e3a5f; margin-top: 18pt; border-bottom: 1pt solid #e2e8f0; padding-bottom: 4pt; }
  h3 { font-size: 12pt; color: #1e3a5f; margin-top: 12pt; }
  p { margin: 6pt 0; line-height: 1.5; }
  table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
  th { background: #1d4ed8; color: white; padding: 6pt 8pt; text-align: left; font-size: 10pt; }
  td { border: 0.5pt solid #e2e8f0; padding: 5pt 8pt; font-size: 10pt; }
  tr:nth-child(even) td { background: #f8fafc; }
  .badge { padding: 2pt 6pt; border-radius: 4pt; font-size: 9pt; font-weight: bold; }
  .meta { color: #64748b; font-size: 10pt; margin-bottom: 18pt; }
</style></head><body>`;

  html += `<h1>${esc(title)}</h1>
<p class="meta">${esc(data.organization_name ?? '')} · ${esc(data.transportation_mode ?? '')} · Generated ${new Date(data.generated_at ?? '').toLocaleDateString()}</p>`;

  if (execSection) {
    html += `<h2>Executive Summary</h2>
<p><strong>${esc(execSection.headline ?? '')}</strong></p>
<p>${esc(execSection.statement ?? execSection.overall_health_statement ?? '')}</p>`;
    if (findings.length) {
      html += `<h3>Key Findings</h3><ul>${findings.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
    }
    if (concerns.length) {
      html += `<h3>Critical Concerns</h3><ul>${concerns.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;
    }
    if (execSection.financial_impact ?? execSection.financial_impact_estimate) {
      html += `<p><strong>Financial Impact:</strong> ${esc(execSection.financial_impact ?? execSection.financial_impact_estimate ?? '')}</p>`;
    }
  }

  if (data.key_metrics?.length) {
    html += `<h2>Key Metrics</h2><table><tr><th>Metric</th><th>Value</th><th>Context</th></tr>`;
    data.key_metrics.forEach(m => {
      html += `<tr><td>${esc(m.label)}</td><td><strong>${esc(m.value)}</strong></td><td>${esc(m.context ?? '')}</td></tr>`;
    });
    html += `</table>`;
  }

  if (data.category_scores?.length) {
    html += `<h2>Category Scores</h2><table><tr><th>Category</th><th>Score</th><th>Risk Level</th><th>Summary</th></tr>`;
    data.category_scores.forEach(c => {
      html += `<tr><td>${esc(c.label)}</td><td>${Math.round(c.score)}</td><td style="color:${sev(c.risk_level)}">${esc(c.risk_level)}</td><td>${esc(c.summary ?? '')}</td></tr>`;
    });
    html += `</table>`;
  }

  const risks = data.risk_items ?? data.top_risks ?? [];
  if (risks.length) {
    html += `<h2>Risk Items</h2><table><tr><th>#</th><th>Risk</th><th>Severity</th><th>Mitigation</th></tr>`;
    risks.forEach((r, i) => {
      const rr = r as Record<string, unknown>;
      html += `<tr><td>${i + 1}</td><td>${esc(rr.title as string)}</td><td style="color:${sev(rr.severity as string)}">${esc(rr.severity as string)}</td><td>${esc((rr.mitigation as string) ?? '')}</td></tr>`;
    });
    html += `</table>`;
  }

  const recs = data.recommendations ?? data.priority_recommendations ?? [];
  if (recs.length) {
    html += `<h2>Recommendations</h2><table><tr><th>#</th><th>Action</th><th>Timeline</th><th>Owner</th><th>Impact</th></tr>`;
    recs.forEach((r, i) => {
      const rr = r as Record<string, unknown>;
      html += `<tr><td>${i + 1}</td><td>${esc(rr.action as string)}</td><td>${esc((rr.timeline ?? rr.timeframe) as string)}</td><td>${esc((rr.owner ?? '') as string)}</td><td>${esc((rr.expected_impact ?? rr.estimated_impact ?? '') as string)}</td></tr>`;
    });
    html += `</table>`;
  }

  if (data.sections?.length) {
    data.sections.forEach(s => {
      html += `<h2>${esc(s.title)}</h2><p>${esc(s.summary)}</p>`;
      if (s.items?.length) {
        html += `<ul>`;
        s.items.forEach(item => {
          const icon = item.status === 'pass' ? '✓' : item.status === 'fail' ? '✗' : '•';
          html += `<li>${icon} ${esc(item.text)}${item.detail ? ` — <em>${esc(item.detail)}</em>` : ''}</li>`;
        });
        html += `</ul>`;
      }
    });
  }

  html += `<p class="meta" style="margin-top:24pt">Confidence Score: ${data.confidence_score ?? 'N/A'}% · Powered by Claude Opus 4.7</p>`;
  html += `</body></html>`;

  const blob = new Blob([html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Excel: structured workbook ───────────────────────────────────────────────

export function exportExcel(data: ReportData, title: string) {
  const wb = XLSX.utils.book_new();

  // Summary sheet
  const summaryRows = [
    ['Report', title],
    ['Organization', data.organization_name ?? ''],
    ['Mode', data.transportation_mode ?? ''],
    ['Generated', data.generated_at ? new Date(data.generated_at).toLocaleString() : ''],
    ['Confidence Score', `${data.confidence_score ?? 'N/A'}%`],
    [],
    ['Executive Summary'],
    [data.executive_summary?.headline ?? ''],
    [data.executive_summary?.statement ?? data.executive_summary?.overall_health_statement ?? ''],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
  ws1['!cols'] = [{ wch: 22 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Summary');

  // Key Metrics sheet
  if (data.key_metrics?.length) {
    const rows = [['Metric', 'Value', 'Context', 'Status'], ...data.key_metrics.map(m => [m.label, m.value, m.context ?? '', m.status ?? ''])];
    const ws2 = XLSX.utils.aoa_to_sheet(rows);
    ws2['!cols'] = [{ wch: 28 }, { wch: 20 }, { wch: 50 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Key Metrics');
  }

  // Category Scores sheet
  if (data.category_scores?.length) {
    const rows = [['Category', 'Score', 'Risk Level', 'Summary'],
      ...data.category_scores.map(c => [c.label, Math.round(c.score), c.risk_level, c.summary ?? ''])];
    const ws3 = XLSX.utils.aoa_to_sheet(rows);
    ws3['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 14 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Category Scores');
  }

  // Risks sheet
  const risks = data.risk_items ?? data.top_risks ?? [];
  if (risks.length) {
    const rows = [['#', 'Title', 'Severity', 'Description', 'Mitigation'],
      ...risks.map((r, i) => {
        const rr = r as Record<string, unknown>;
        return [i + 1, rr.title, rr.severity, rr.description, rr.mitigation];
      })];
    const ws4 = XLSX.utils.aoa_to_sheet(rows);
    ws4['!cols'] = [{ wch: 4 }, { wch: 30 }, { wch: 12 }, { wch: 50 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, ws4, 'Risks');
  }

  // Recommendations sheet
  const recs = data.recommendations ?? data.priority_recommendations ?? [];
  if (recs.length) {
    const rows = [['#', 'Action', 'Category', 'Timeline', 'Owner', 'Expected Impact', 'Effort'],
      ...recs.map((r, i) => {
        const rr = r as Record<string, unknown>;
        return [i + 1, rr.action, rr.category ?? '', (rr.timeline ?? rr.timeframe) ?? '', rr.owner ?? '', (rr.expected_impact ?? rr.estimated_impact) ?? '', rr.effort ?? ''];
      })];
    const ws5 = XLSX.utils.aoa_to_sheet(rows);
    ws5['!cols'] = [{ wch: 4 }, { wch: 40 }, { wch: 20 }, { wch: 12 }, { wch: 20 }, { wch: 40 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws5, 'Recommendations');
  }

  // Sections sheet (checklist items)
  if (data.sections?.length) {
    const rows = [['Section', 'Item Type', 'Status', 'Text', 'Detail']];
    data.sections.forEach(s => {
      s.items?.forEach(item => {
        rows.push([s.title, item.type, item.status ?? '', item.text, item.detail ?? '']);
      });
    });
    if (rows.length > 1) {
      const ws6 = XLSX.utils.aoa_to_sheet(rows);
      ws6['!cols'] = [{ wch: 28 }, { wch: 16 }, { wch: 12 }, { wch: 50 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, ws6, 'Detail Sections');
    }
  }

  XLSX.writeFile(wb, `${title.replace(/[^a-z0-9]/gi, '_')}.xlsx`);
}

import { lazy, Suspense, Component, type ReactNode, type ErrorInfo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ConfigProvider } from './contexts/ConfigContext';
import AppShell from './components/layout/AppShell';
import AuthGuard from './components/auth/AuthGuard';
import ClientPortalShell from './components/client-portal/ClientPortalShell';
import MainLayout from './components/layout/MainLayout';

// ─── Top-level error boundary ─────────────────────────────────────────────────

interface EBState { hasError: boolean; message: string }

class AppErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): EBState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-500 mb-6">An unexpected error occurred. Please refresh the page to continue.</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Page-level lazy imports ──────────────────────────────────────────────────

// Public
const LandingPage            = lazy(() => import('./pages/landing/LandingPage'));
const FeaturesPage           = lazy(() => import('./pages/public/FeaturesPage'));
const PricingPage            = lazy(() => import('./pages/public/PricingPage'));
const AboutPage              = lazy(() => import('./pages/public/AboutPage'));
const DemoPage               = lazy(() => import('./pages/public/DemoPage'));
const AssessmentInfoPage     = lazy(() => import('./pages/public/AssessmentInfoPage'));

// Auth
const LoginPage              = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage           = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage     = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const UnauthorizedPage       = lazy(() => import('./pages/auth/UnauthorizedPage'));

// Core internal
const DashboardPage          = lazy(() => import('./pages/dashboard/DashboardPage'));
const AssessmentsPage        = lazy(() => import('./pages/assessment/AssessmentsPage'));
const NewIntakePage          = lazy(() => import('./pages/assessment/NewIntakePage'));
const IntakeFormPage         = lazy(() => import('./pages/assessment/IntakeFormPage'));
const ReportingCenterPage    = lazy(() => import('./pages/reports/ReportingCenterPage'));
const ReportViewerPage       = lazy(() => import('./pages/reports/ReportViewerPage'));
const SettingsPage           = lazy(() => import('./pages/settings/SettingsPage'));
const DocumentsPage          = lazy(() => import('./pages/documents/DocumentsPage'));
const TBHIScorePage          = lazy(() => import('./pages/scoring/TBHIScorePage'));
const BenchmarkComparisonPage = lazy(() => import('./pages/scoring/BenchmarkComparisonPage'));
const HealthReportPage       = lazy(() => import('./pages/reports/HealthReportPage'));

// Platform modules
const BillingPage            = lazy(() => import('./pages/billing/BillingPage'));
const WorkflowCenterPage     = lazy(() => import('./pages/workflow/WorkflowCenterPage'));
const DataQualityEnginePage  = lazy(() => import('./pages/data-quality/DataQualityEnginePage'));
const PlatformPage           = lazy(() => import('./pages/platform/PlatformPage'));
const APIIntegrationCenterPage = lazy(() => import('./pages/api-integrations/APIIntegrationCenterPage'));

// AI Agent Center
const AgentCenterPage        = lazy(() => import('./pages/agents/AgentCenterPage'));
const BenchmarkAgentsPage    = lazy(() => import('./pages/agents/BenchmarkAgentsPage'));

// Security
const SecurityPage           = lazy(() => import('./pages/security/SecurityPage'));

// Engine Catalog
const EnginesPage            = lazy(() => import('./pages/engines/EnginesPage'));
const ScoringEnginePage      = lazy(() => import('./pages/engines/ScoringEnginePage'));
const ReportEnginePage       = lazy(() => import('./pages/engines/ReportEnginePage'));
const NormalizationEnginePage = lazy(() => import('./pages/engines/NormalizationEnginePage'));
const AlertAnomalyEnginePage = lazy(() => import('./pages/engines/AlertAnomalyEnginePage'));
const TBHIWorkbookEnginePage = lazy(() => import('./pages/engines/TBHIWorkbookEnginePage'));
const APIVaultMonitoringPage = lazy(() => import('./pages/engines/APIVaultMonitoringPage'));
const APIKeyVaultModulePage  = lazy(() => import('./pages/engines/APIKeyVaultModulePage'));
const APITestFrameworkPage   = lazy(() => import('./pages/engines/APITestFrameworkPage'));
const FuelEmissionsEnginePage = lazy(() => import('./pages/engines/FuelEmissionsEnginePage'));

// Configuration Engine
const ConfigurationDashboardPage = lazy(() => import('./pages/config/ConfigurationDashboardPage'));

// Benchmark module
const BenchmarkDashboardPage    = lazy(() => import('./pages/benchmark/BenchmarkDashboardPage'));
const BenchmarkSourcesPage      = lazy(() => import('./pages/benchmark/BenchmarkSourcesPage'));
const BenchmarkCategoriesPage   = lazy(() => import('./pages/benchmark/BenchmarkCategoriesPage'));
const BenchmarkMetricsPage      = lazy(() => import('./pages/benchmark/BenchmarkMetricsPage'));
const BenchmarkImportCenterPage = lazy(() => import('./pages/benchmark/BenchmarkImportCenterPage'));
const BenchmarkFileIngestionPage = lazy(() => import('./pages/benchmark/BenchmarkFileIngestionPage'));
const BenchmarkIngestionWorkflowPage = lazy(() => import('./pages/benchmark/BenchmarkIngestionWorkflowPage'));
const BenchmarkApprovalQueuePage = lazy(() => import('./pages/benchmark/BenchmarkApprovalQueuePage'));
const BenchmarkImportApprovalQueuePage = lazy(() => import('./pages/benchmark/BenchmarkImportApprovalQueuePage'));
const BenchmarkHistoryPage      = lazy(() => import('./pages/benchmark/BenchmarkHistoryPage'));
const BenchmarkAnalyticsPage    = lazy(() => import('./pages/benchmark/BenchmarkAnalyticsPage'));
const BenchmarkDocExtractionPage = lazy(() => import('./pages/benchmark/BenchmarkDocExtractionPage'));
const IndicatorDictionaryPage   = lazy(() => import('./pages/benchmark/IndicatorDictionaryPage'));
const BenchmarkRangesPage       = lazy(() => import('./pages/benchmark/BenchmarkRangesPage'));
const BenchmarkTrendAnalysisPage = lazy(() => import('./pages/benchmark/BenchmarkTrendAnalysisPage'));
const MethodologyManagerPage    = lazy(() => import('./pages/benchmark/MethodologyManagerPage'));
const IndustryRankingsPage      = lazy(() => import('./pages/benchmark/IndustryRankingsPage'));
const DataSourceCatalogPage     = lazy(() => import('./pages/benchmark/DataSourceCatalogPage'));
const APIKeyManagerPage         = lazy(() => import('./pages/benchmark/APIKeyManagerPage'));
const DataQualityReviewPage     = lazy(() => import('./pages/benchmark/DataQualityReviewPage'));
const PeerGroupEnginePage       = lazy(() => import('./pages/benchmark/PeerGroupEnginePage'));
const SourceAuditFrameworkPage  = lazy(() => import('./pages/benchmark/SourceAuditFrameworkPage'));
const FeedHealthMonitorPage     = lazy(() => import('./pages/benchmark/FeedHealthMonitorPage'));
const APISourceIngestionPage    = lazy(() => import('./pages/benchmark/APISourceIngestionPage'));
const BenchmarkExtractionEnginePage = lazy(() => import('./pages/benchmark/BenchmarkExtractionEnginePage'));
const BenchmarkImportStagingPage = lazy(() => import('./pages/benchmark/BenchmarkImportStagingPage'));
const BenchmarkDataQualityEnginePage = lazy(() => import('./pages/benchmark/BenchmarkDataQualityEnginePage'));
const ScorecardDashboardPage    = lazy(() => import('./pages/scorecards/ScorecardDashboardPage'));
const SourceLibraryPage         = lazy(() => import('./pages/benchmark/SourceLibraryPage'));
const SourceFileRegistryPage    = lazy(() => import('./pages/benchmark/SourceFileRegistryPage'));
const ExtractionTemplatesPage   = lazy(() => import('./pages/benchmark/ExtractionTemplatesPage'));

// QA / Observability / Admin
const ProductionReadinessDashboardPage = lazy(() => import('./pages/qa/ProductionReadinessDashboardPage'));
const ObservabilityDashboardPage       = lazy(() => import('./pages/observability/ObservabilityDashboardPage'));
const TenantManagementPage             = lazy(() => import('./pages/admin/TenantManagementPage'));
const MetricCatalogPage                = lazy(() => import('./pages/admin/MetricCatalogPage'));
const ServerLogsPage                   = lazy(() => import('./pages/admin/ServerLogsPage'));

// Dataset Detection
const DatasetDetectionEnginePage = lazy(() => import('./pages/detection/DatasetDetectionEnginePage'));

// IRS SOI
const IRSSOIImportDashboardPage  = lazy(() => import('./pages/irs-soi/IRSSOIImportDashboardPage'));
const IRSSOIFinancialMetricsPage = lazy(() => import('./pages/irs-soi/IRSSOIFinancialMetricsPage'));
const IRSSOIReleaseCalendarPage  = lazy(() => import('./pages/irs-soi/IRSSOIReleaseCalendarPage'));
const IRSSOISourceMonitoringPage = lazy(() => import('./pages/irs-soi/IRSSOISourceMonitoringPage'));
const IRSSOIBenchmarkReviewPage  = lazy(() => import('./pages/irs-soi/IRSSOIBenchmarkReviewPage'));

// FMCSA
const FMCSAImportDashboardPage = lazy(() => import('./pages/fmcsa/FMCSAImportDashboardPage'));
const FMCSACrashReviewPage     = lazy(() => import('./pages/fmcsa/FMCSACrashReviewPage'));
const FMCSABasicMeasuresPage   = lazy(() => import('./pages/fmcsa/FMCSABasicMeasuresPage'));
const FMCSACarrierSafetyPage   = lazy(() => import('./pages/fmcsa/FMCSACarrierSafetyPage'));
const FMCSADataQualityPage     = lazy(() => import('./pages/fmcsa/FMCSADataQualityPage'));
const FMCSARiskScorePage       = lazy(() => import('./pages/fmcsa/FMCSARiskScorePage'));

// Dashboards
const ImportDashboardPage           = lazy(() => import('./pages/dashboards/ImportDashboardPage'));
const SourceHealthDashboardPage     = lazy(() => import('./pages/dashboards/SourceHealthDashboardPage'));
const BenchmarkOverviewDashboardPage = lazy(() => import('./pages/dashboards/BenchmarkOverviewDashboardPage'));

// Checkout
const CheckoutSelectPage  = lazy(() => import('./pages/checkout/CheckoutSelectPage'));
const CheckoutSuccessPage = lazy(() => import('./pages/checkout/CheckoutSuccessPage'));
const CheckoutCancelPage  = lazy(() => import('./pages/checkout/CheckoutCancelPage'));

// Client Portal
const ClientDashboardPage     = lazy(() => import('./pages/client-portal/ClientDashboardPage'));
const ClientAssessmentsPage   = lazy(() => import('./pages/client-portal/ClientAssessmentsPage'));
const ClientDocumentsPage     = lazy(() => import('./pages/client-portal/ClientDocumentsPage'));
const ClientReportsPage       = lazy(() => import('./pages/client-portal/ClientReportsPage'));
const ClientBillingPage       = lazy(() => import('./pages/client-portal/ClientBillingPage'));
const ClientProfilePage       = lazy(() => import('./pages/client-portal/ClientProfilePage'));
const ClientSettingsPage      = lazy(() => import('./pages/client-portal/ClientSettingsPage'));
const ClientMeetingsPage      = lazy(() => import('./pages/client-portal/ClientMeetingsPage'));
const ClientNotificationsPage = lazy(() => import('./pages/client-portal/ClientNotificationsPage'));
const ClientActionPlanPage    = lazy(() => import('./pages/client-portal/ClientActionPlanPage'));
const ClientBenchmarkPage     = lazy(() => import('./pages/client-portal/ClientBenchmarkPage'));
const ClientHealthCheckPage   = lazy(() => import('./pages/client-portal/ClientHealthCheckPage'));

// ─── Loading fallback ─────────────────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading…</p>
      </div>
    </div>
  );
}

// ─── Route guards ─────────────────────────────────────────────────────────────

function Internal({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['admin', 'consultant']}>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['admin']} redirectClientToPortal={false}>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}

function Portal({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <ClientPortalShell>{children}</ClientPortalShell>
    </AuthGuard>
  );
}

// ─── Routes ───────────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ── Public (MainLayout) ── */}
        <Route path="/"            element={<LandingPage />} />
        <Route path="/features"    element={<MainLayout><FeaturesPage /></MainLayout>} />
        <Route path="/pricing"     element={<MainLayout><PricingPage /></MainLayout>} />
        <Route path="/about"       element={<MainLayout><AboutPage /></MainLayout>} />
        <Route path="/demo"        element={<MainLayout><DemoPage /></MainLayout>} />
        <Route path="/assessment"  element={<MainLayout><AssessmentInfoPage /></MainLayout>} />

        {/* ── Auth ── */}
        <Route path="/signin"          element={<LoginPage />} />
        <Route path="/login"           element={<LoginPage />} />
        <Route path="/register"        element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/unauthorized"    element={<UnauthorizedPage />} />

        {/* ── Internal (consultant / admin) ── */}
        <Route path="/dashboard"       element={<Internal><DashboardPage /></Internal>} />
        <Route path="/assessments"                element={<Internal><AssessmentsPage /></Internal>} />
        <Route path="/assessments/new"            element={<Internal><NewIntakePage /></Internal>} />
        <Route path="/assessments/intake/:id"     element={<Internal><IntakeFormPage /></Internal>} />
        <Route path="/assessments/:id/score"               element={<Internal><TBHIScorePage /></Internal>} />
        <Route path="/assessments/:id/benchmark-comparison" element={<Internal><BenchmarkComparisonPage /></Internal>} />
        <Route path="/assessments/:id/report"               element={<Internal><HealthReportPage /></Internal>} />
        <Route path="/assessments/:id"            element={<Internal><AssessmentsPage /></Internal>} />
        <Route path="/agents"          element={<Internal><AgentCenterPage /></Internal>} />
        <Route path="/agents/benchmark" element={<Internal><BenchmarkAgentsPage /></Internal>} />
        <Route path="/security"        element={<AdminOnly><SecurityPage /></AdminOnly>} />
        <Route path="/engines"         element={<Internal><EnginesPage /></Internal>} />
        <Route path="/engines/scoring" element={<Internal><ScoringEnginePage /></Internal>} />
        <Route path="/engines/report"         element={<Internal><ReportEnginePage /></Internal>} />
        <Route path="/engines/normalization"   element={<Internal><NormalizationEnginePage /></Internal>} />
        <Route path="/engines/alerts"           element={<Internal><AlertAnomalyEnginePage /></Internal>} />
        <Route path="/engines/tbhi-workbook"     element={<Internal><TBHIWorkbookEnginePage /></Internal>} />
        <Route path="/engines/api-vault"          element={<Internal><APIVaultMonitoringPage /></Internal>} />
        <Route path="/engines/api-keys"           element={<AdminOnly><APIKeyVaultModulePage /></AdminOnly>} />
        <Route path="/engines/api-testing"        element={<Internal><APITestFrameworkPage /></Internal>} />
        <Route path="/engines/fuel-emissions"      element={<Internal><FuelEmissionsEnginePage /></Internal>} />
        <Route path="/api-integrations" element={<Internal><APIIntegrationCenterPage /></Internal>} />
        <Route path="/reports"           element={<Internal><ReportingCenterPage /></Internal>} />
        <Route path="/reports/:reportId" element={<Internal><ReportViewerPage /></Internal>} />
        <Route path="/documents"       element={<Internal><DocumentsPage /></Internal>} />
        <Route path="/settings"        element={<Internal><SettingsPage /></Internal>} />
        <Route path="/billing"         element={<Internal><BillingPage /></Internal>} />
        <Route path="/workflow"        element={<Internal><WorkflowCenterPage /></Internal>} />
        <Route path="/data-quality"    element={<Internal><DataQualityEnginePage /></Internal>} />
        <Route path="/platform"        element={<AdminOnly><PlatformPage /></AdminOnly>} />
        <Route path="/config"           element={<AdminOnly><ConfigurationDashboardPage /></AdminOnly>} />
        <Route path="/admin/server-logs" element={<AdminOnly><ServerLogsPage /></AdminOnly>} />

        {/* Benchmark module */}
        <Route path="/benchmarks"            element={<Internal><BenchmarkDashboardPage /></Internal>} />
        <Route path="/benchmarks/sources"    element={<Internal><BenchmarkSourcesPage /></Internal>} />
        <Route path="/benchmarks/categories" element={<Internal><BenchmarkCategoriesPage /></Internal>} />
        <Route path="/benchmarks/metrics"    element={<Internal><BenchmarkMetricsPage /></Internal>} />
        <Route path="/benchmarks/import"           element={<Internal><BenchmarkImportCenterPage /></Internal>} />
        <Route path="/benchmarks/file-ingestion"       element={<Internal><BenchmarkFileIngestionPage /></Internal>} />
        <Route path="/benchmarks/ingestion-workflow"   element={<Internal><BenchmarkIngestionWorkflowPage /></Internal>} />
        <Route path="/benchmarks/approval"        element={<Internal><BenchmarkApprovalQueuePage /></Internal>} />
        <Route path="/benchmarks/import-approval" element={<Internal><BenchmarkImportApprovalQueuePage /></Internal>} />
        <Route path="/benchmarks/history"    element={<Internal><BenchmarkHistoryPage /></Internal>} />
        <Route path="/benchmarks/analytics"     element={<Internal><BenchmarkAnalyticsPage /></Internal>} />
        <Route path="/benchmarks/doc-extraction" element={<Internal><BenchmarkDocExtractionPage /></Internal>} />
        <Route path="/benchmarks/indicators"      element={<Internal><IndicatorDictionaryPage /></Internal>} />
        <Route path="/benchmarks/ranges"          element={<Internal><BenchmarkRangesPage /></Internal>} />
        <Route path="/benchmarks/trends"          element={<Internal><BenchmarkTrendAnalysisPage /></Internal>} />
        <Route path="/benchmarks/methodology"     element={<Internal><MethodologyManagerPage /></Internal>} />
        <Route path="/benchmarks/rankings"        element={<Internal><IndustryRankingsPage /></Internal>} />
        <Route path="/benchmarks/data-sources"    element={<Internal><DataSourceCatalogPage /></Internal>} />
        <Route path="/benchmarks/api-keys"        element={<AdminOnly><APIKeyManagerPage /></AdminOnly>} />
        <Route path="/benchmarks/data-quality"    element={<Internal><DataQualityReviewPage /></Internal>} />
        <Route path="/benchmarks/peer-groups"      element={<Internal><PeerGroupEnginePage /></Internal>} />
        <Route path="/benchmarks/source-audit"     element={<Internal><SourceAuditFrameworkPage /></Internal>} />
        <Route path="/benchmarks/feed-health"      element={<Internal><FeedHealthMonitorPage /></Internal>} />
        <Route path="/benchmarks/api-ingestion"          element={<Internal><APISourceIngestionPage /></Internal>} />
        <Route path="/benchmarks/extraction-engine"     element={<Internal><BenchmarkExtractionEnginePage /></Internal>} />
        <Route path="/benchmarks/import-staging"         element={<Internal><BenchmarkImportStagingPage /></Internal>} />
        <Route path="/benchmarks/quality-engine"         element={<Internal><BenchmarkDataQualityEnginePage /></Internal>} />
        <Route path="/benchmarks/source-library"       element={<Internal><SourceLibraryPage /></Internal>} />
        <Route path="/benchmarks/file-registry"         element={<Internal><SourceFileRegistryPage /></Internal>} />
        <Route path="/benchmarks/extraction-templates" element={<Internal><ExtractionTemplatesPage /></Internal>} />

        {/* QA / Observability / Admin */}
        <Route path="/qa/production-readiness"         element={<AdminOnly><ProductionReadinessDashboardPage /></AdminOnly>} />
        <Route path="/observability"                   element={<AdminOnly><ObservabilityDashboardPage /></AdminOnly>} />
        <Route path="/admin/tenants"                   element={<AdminOnly><TenantManagementPage /></AdminOnly>} />
        <Route path="/admin/metric-catalog"            element={<AdminOnly><MetricCatalogPage /></AdminOnly>} />

        {/* Dataset Detection */}
        <Route path="/detection"                    element={<Internal><DatasetDetectionEnginePage /></Internal>} />

        {/* IRS SOI */}
        <Route path="/irs-soi"                      element={<Internal><IRSSOIImportDashboardPage /></Internal>} />
        <Route path="/irs-soi/financial-metrics"    element={<Internal><IRSSOIFinancialMetricsPage /></Internal>} />
        <Route path="/irs-soi/release-calendar"     element={<Internal><IRSSOIReleaseCalendarPage /></Internal>} />
        <Route path="/irs-soi/source-monitoring"    element={<Internal><IRSSOISourceMonitoringPage /></Internal>} />
        <Route path="/irs-soi/benchmark-review"     element={<Internal><IRSSOIBenchmarkReviewPage /></Internal>} />

        {/* FMCSA */}
        <Route path="/fmcsa"                   element={<Internal><FMCSAImportDashboardPage /></Internal>} />
        <Route path="/fmcsa/crash-review"      element={<Internal><FMCSACrashReviewPage /></Internal>} />
        <Route path="/fmcsa/basic-measures"    element={<Internal><FMCSABasicMeasuresPage /></Internal>} />
        <Route path="/fmcsa/carrier-safety"    element={<Internal><FMCSACarrierSafetyPage /></Internal>} />
        <Route path="/fmcsa/data-quality"      element={<Internal><FMCSADataQualityPage /></Internal>} />
        <Route path="/fmcsa/risk-score"        element={<Internal><FMCSARiskScorePage /></Internal>} />

        {/* Dashboards */}
        <Route path="/dashboards/imports"        element={<Internal><ImportDashboardPage /></Internal>} />
        <Route path="/dashboards/source-health"  element={<Internal><SourceHealthDashboardPage /></Internal>} />
        <Route path="/dashboards/benchmarks"     element={<Internal><BenchmarkOverviewDashboardPage /></Internal>} />

        {/* Scorecards */}
        <Route path="/scorecards"      element={<Internal><ScorecardDashboardPage /></Internal>} />
        <Route path="/scorecards/:id"  element={<Internal><ScorecardDashboardPage /></Internal>} />

        {/* Checkout */}
        <Route path="/checkout"         element={<AuthGuard><CheckoutSelectPage /></AuthGuard>} />
        <Route path="/checkout/success" element={<AuthGuard><CheckoutSuccessPage /></AuthGuard>} />
        <Route path="/checkout/cancel"  element={<AuthGuard><CheckoutCancelPage /></AuthGuard>} />

        {/* Client Portal */}
        <Route path="/portal"                 element={<Portal><ClientDashboardPage /></Portal>} />
        <Route path="/portal/assessments"     element={<Portal><ClientAssessmentsPage /></Portal>} />
        <Route path="/portal/assessments/:id" element={<Portal><ClientAssessmentsPage /></Portal>} />
        <Route path="/portal/documents"       element={<Portal><ClientDocumentsPage /></Portal>} />
        <Route path="/portal/reports"         element={<Portal><ClientReportsPage /></Portal>} />
        <Route path="/portal/billing"         element={<Portal><ClientBillingPage /></Portal>} />
        <Route path="/portal/profile"         element={<Portal><ClientProfilePage /></Portal>} />
        <Route path="/portal/settings"        element={<Portal><ClientSettingsPage /></Portal>} />
        <Route path="/portal/meetings"        element={<Portal><ClientMeetingsPage /></Portal>} />
        <Route path="/portal/notifications"   element={<Portal><ClientNotificationsPage /></Portal>} />
        <Route path="/portal/action-plan"     element={<Portal><ClientActionPlanPage /></Portal>} />
        <Route path="/portal/benchmark"       element={<Portal><ClientBenchmarkPage /></Portal>} />
        <Route path="/portal/intake"          element={<Portal><ClientHealthCheckPage /></Portal>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ConfigProvider>
            <AppRoutes />
          </ConfigProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}

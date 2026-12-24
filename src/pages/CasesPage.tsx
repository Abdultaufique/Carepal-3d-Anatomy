import {
  AlertTriangle,
  FileUp,
  FolderOpen,
  Plus,
  Search,
  Settings2,
  Shield,
  Stethoscope,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClinicalCaseDetailView } from '../components/clinical/ClinicalCaseDetailView';
import { CreateClinicalCaseModal } from '../components/clinical/CreateClinicalCaseModal';
import {
  getClinicalCaseBundle,
  getExtractionProviderStatus,
  listClinicalCases,
  listClinicalTemplates,
  saveClinicalTemplateVersion,
  type ClinicalActorHeaders,
} from '../services/clinicalCasesService';
import { useAppStore } from '../stores/useAppStore';
import {
  CASE_STATUSES,
  CLINICAL_ROLES,
  type ClinicalCaseDetailBundle,
  type ClinicalCaseRecord,
  type ClinicalCaseTemplate,
  type ClinicalRole,
} from '../types/clinicalCases';

export function CasesPage() {
  const { activeDbPatientId } = useAppStore();

  const [actor, setActor] = useState<ClinicalActorHeaders>({
    userId: 'demo-clinician',
    role: 'Treating Clinician',
  });
  const [cases, setCases] = useState<ClinicalCaseRecord[]>([]);
  const [templates, setTemplates] = useState<ClinicalCaseTemplate[]>([]);
  const [selectedBundle, setSelectedBundle] = useState<ClinicalCaseDetailBundle | null>(null);
  const [providerStatus, setProviderStatus] = useState<{
    geminiDemoEnabled: boolean;
    allowRealPatientGemini: boolean;
    geminiModel: string;
    geminiKeyConfigured: boolean;
    activeDefaultProvider: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Search, filter, sort
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'updated' | 'code'>('updated');

  // Create Case Modal (Upload-first)
  const [createOpen, setCreateOpen] = useState(false);

  // Admin Template Config Modal
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [newTplId, setNewTplId] = useState('');
  const [newTplTitle, setNewTplTitle] = useState('');
  const [newTplFieldLabel, setNewTplFieldLabel] = useState('');

  const loadDashboard = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [caseList, tplList, prov] = await Promise.all([
        listClinicalCases(undefined, actor),
        listClinicalTemplates(),
        getExtractionProviderStatus(),
      ]);
      setCases(caseList);
      setTemplates(tplList);
      setProviderStatus(prov);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Clinical Cases.');
    } finally {
      setLoading(false);
    }
  }, [actor]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      listClinicalCases(undefined, actor),
      listClinicalTemplates(),
      getExtractionProviderStatus(),
    ])
      .then(([caseList, tplList, prov]) => {
        if (!active) return;
        setCases(caseList);
        setTemplates(tplList);
        setProviderStatus(prov);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load Clinical Cases.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actor]);

  const openCase = async (caseId: string) => {
    setErrorMsg(null);
    try {
      const bundle = await getClinicalCaseBundle(caseId, actor);
      setSelectedBundle(bundle);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open case.');
    }
  };

  const refreshSelectedBundle = async () => {
    if (!selectedBundle) return;
    const bundle = await getClinicalCaseBundle(selectedBundle.caseRecord.id, actor);
    setSelectedBundle(bundle);
    await loadDashboard();
  };

  const filteredCases = useMemo(() => {
    let list = cases.filter((c) => {
      if (statusFilter !== 'All' && c.case_status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.case_category !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase().trim();
        return (
          c.case_code.toLowerCase().includes(q) ||
          c.case_title.toLowerCase().includes(q) ||
          c.patient_alias.toLowerCase().includes(q) ||
          c.affected_body_part.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'code') {
      list = [...list].sort((a, b) => a.case_code.localeCompare(b.case_code));
    } else {
      list = [...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    }
    return list;
  }, [cases, statusFilter, categoryFilter, query, sortBy]);

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplTitle.trim()) return;
    setErrorMsg(null);
    try {
      const id =
        newTplId.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
        newTplTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await saveClinicalTemplateVersion(
        {
          id,
          category: newTplTitle.trim(),
          title: newTplTitle.trim(),
          description: `Custom administrator template (${newTplTitle.trim()})`,
          applicableSystems: ['organs'],
          relevantDocuments: ['General Medical Report', 'Nursing Progress Notes'],
          recoveryMeasures: ['Clinician review'],
          followUpFields: ['Follow-up date'],
          isActive: true,
          fields: newTplFieldLabel.trim()
            ? [{ key: 'customPrimary', label: newTplFieldLabel.trim(), type: 'text', required: true }]
            : [],
        },
        actor
      );
      setTemplateModalOpen(false);
      setNewTplId('');
      setNewTplTitle('');
      setNewTplFieldLabel('');
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Template update failed.');
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 px-3 pb-24 pt-3 sm:px-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[#1E88FF]" />
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Clinical Cases
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Patient-specific clinical documentation, treatment and recovery visualization.
          </p>
        </div>

        {/* Actor / Role Context & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] text-slate-200">
            <Shield className="h-3.5 w-3.5 text-[#1E88FF]" />
            <select
              aria-label="Active Clinical Role"
              value={actor.role}
              onChange={(e) => {
                setSelectedBundle(null);
                setActor((prev) => ({ ...prev, role: e.target.value as ClinicalRole }));
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none"
            >
              {CLINICAL_ROLES.map((r) => (
                <option key={r} value={r} className="bg-slate-900">
                  {r}
                </option>
              ))}
            </select>
          </div>

          {!selectedBundle && (
            <>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E88FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Create New Clinical Case
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                <FileUp className="h-3.5 w-3.5" />
                Upload Medical Record
              </button>
              {cases.length > 0 && (
                <button
                  type="button"
                  onClick={() => void openCase(cases[0].id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-[#1E88FF]" />
                  Continue Existing Case
                </button>
              )}
              {actor.role === 'Administrator' && (
                <button
                  type="button"
                  onClick={() => setTemplateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <Settings2 className="h-3.5 w-3.5 text-[#1E88FF]" />
                  Template Config
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {selectedBundle ? (
        <ClinicalCaseDetailView
          bundle={selectedBundle}
          actor={actor}
          providerStatus={providerStatus}
          onBack={() => {
            setSelectedBundle(null);
            void loadDashboard();
          }}
          onRefresh={refreshSelectedBundle}
        />
      ) : (
        <>
          {/* Search, Filter & Sort */}
          <div className="glass-card flex flex-wrap items-center gap-2 rounded-2xl p-3">
            <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Case ID, alias, body part..."
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 py-2 pl-8 pr-3 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="All">All Statuses</option>
              {CASE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="All">All Categories</option>
              {templates.map((t) => (
                <option key={t.id} value={t.category}>
                  {t.category}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort cases"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'updated' | 'code')}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="updated">Sort: Last Updated</option>
              <option value="code">Sort: Case ID</option>
            </select>
          </div>

          {/* Case List or Honest Empty State */}
          {loading ? (
            <div className="glass-card rounded-3xl p-8 text-center text-xs text-slate-400">
              Loading clinical cases...
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-10 text-center">
              <FileUp className="h-9 w-9 text-[#1E88FF]" />
              <h2 className="mt-3 text-base font-bold text-white">No Clinical Cases Yet</h2>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                No fabricated demo cases are shown. Create a case and upload a synthetic or de-identified medical record to begin structured extraction and 3D anatomy mapping.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <FileUp className="h-4 w-4" />
                Upload Medical Record
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredCases.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void openCase(c.id)}
                  className="glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-4 text-left"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-cyan-300">
                        {c.case_code}
                      </span>
                      <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                        {c.case_status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-white">{c.case_title}</h3>
                    <div className="mt-1 text-xs text-slate-300">
                      {c.patient_alias || 'Anonymous Alias'}
                      {c.age !== null ? ` • ${c.age} yrs` : ''}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                    <div>
                      Category: <span className="text-slate-200">{c.case_category}</span>
                    </div>
                    <div>
                      Body Part:{' '}
                      <span className="text-slate-200">
                        {c.affected_body_part || 'Pending document verification'}
                      </span>
                    </div>
                    <div>
                      Assigned:{' '}
                      <span className="text-slate-200">
                        {c.assigned_professionals.join(', ') || c.owner_user_id}
                      </span>
                    </div>
                    <div>Updated: {new Date(c.updated_at).toLocaleString()}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Upload-First Create New Clinical Case Modal */}
      <CreateClinicalCaseModal
        open={createOpen}
        templates={templates}
        activeDbPatientId={activeDbPatientId}
        actor={actor}
        onClose={() => setCreateOpen(false)}
        onCaseCreatedAndOpened={async (caseId) => {
          setCreateOpen(false);
          await loadDashboard();
          await openCase(caseId);
        }}
      />

      {/* Admin Template Configuration Modal */}
      {templateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#070E1F] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">Add / Version Case Template</h2>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleAddTemplate(e)} className="mt-4 space-y-3 text-xs">
              <input
                type="text"
                placeholder="Template ID (optional, e.g. dermatology)"
                value={newTplId}
                onChange={(e) => setNewTplId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
              <input
                type="text"
                required
                placeholder="Category / Title (e.g. Dermatology)"
                value={newTplTitle}
                onChange={(e) => setNewTplTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
              <input
                type="text"
                placeholder="Primary Required Field Label (optional)"
                value={newTplFieldLabel}
                onChange={(e) => setNewTplFieldLabel(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#1E88FF] py-2 font-semibold text-white hover:bg-sky-500"
              >
                Save Template Version
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

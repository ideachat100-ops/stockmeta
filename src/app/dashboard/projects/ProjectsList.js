"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Plus, X, FolderKanban, Calendar, CheckCircle2, ArrowRight, FileText } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import { formatMoney } from "@/lib/utils";
import { createProjectAction } from "./actions";

export default function ProjectsList({ mode = "ACTIVE", projects, totals }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [state, formAction] = useActionState(createProjectAction, null);
  const [reportProject, setReportProject] = useState(projects[0]?.id ? String(projects[0].id) : "ALL");
  const [reportType, setReportType] = useState("COMBINED");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {mode === "FINISHED" ? "Finished Projects" : "Active Projects & Trips"}
          </h1>
          <p className="text-sm text-slate-500">
            {mode === "FINISHED"
              ? "Completed projects archived for your records."
              : "Track expenses (with bill photos) and sales per project, boat trip, or job."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {mode === "ACTIVE" ? (
            <Link href="/dashboard/projects/finished" className="btn btn-outline">
              <CheckCircle2 size={16} /> Finished ({totals.finishedCount})
            </Link>
          ) : (
            <Link href="/dashboard/projects" className="btn btn-outline">
              <FolderKanban size={16} /> Active ({totals.activeCount})
            </Link>
          )}
          <button type="button" onClick={() => setModalOpen(true)} className="btn btn-primary">
            <Plus size={16} /> New Project
          </button>
        </div>
      </div>

      {/* Overall Summary Across All Projects */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Total Projects</p>
          <p className="mt-1 text-2xl font-bold">{totals.totalProjects}</p>
          <p className="text-xs text-slate-400">
            {totals.activeCount} active · {totals.finishedCount} finished
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Total Expenses</p>
          <p className="mt-1 text-xl font-bold text-rose-600 sm:text-2xl">{formatMoney(totals.totalExpenses)}</p>
          <p className="text-xs text-slate-400">Across all projects</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Total Sales / Income</p>
          <p className="mt-1 text-xl font-bold text-indigo-700 sm:text-2xl">{formatMoney(totals.totalSales)}</p>
          <p className="text-xs text-slate-400">Across all projects</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Net Profit</p>
          <p className={`mt-1 text-xl font-bold sm:text-2xl ${totals.netProfit >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
            {formatMoney(totals.netProfit)}
          </p>
          <p className="text-xs text-slate-400">Sales − Expenses</p>
        </div>
      </div>

      {/* Finished Projects PDF Report Filter */}
      {mode === "FINISHED" && projects.length > 0 && (
        <div className="card space-y-3 border-indigo-200 bg-indigo-50/40 p-4 sm:p-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText size={16} className="text-indigo-600" /> Project PDF Report Filter
            </h2>
            <p className="text-xs text-slate-500">
              Select a finished project and report type (Expenses only, Sales only, or Combined) to view and download PDF.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label text-xs">Select Project</label>
              <select
                value={reportProject}
                onChange={(e) => setReportProject(e.target.value)}
                className="input py-2"
              >
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} ({p.project_date})
                  </option>
                ))}
                <option value="ALL">All Finished Projects ({projects.length})</option>
              </select>
            </div>
            <div>
              <label className="label text-xs">Report Type</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="input py-2"
              >
                <option value="EXPENSES">Expenses Report Only (වියදම් පමණි)</option>
                <option value="SALES">Sales Report Only (විකුණුම් පමණි)</option>
                <option value="COMBINED">Combined Report (වියදම් + විකුණුම් + ලාභය)</option>
              </select>
            </div>
            <div className="flex items-end">
              <Link
                href={`/dashboard/projects/report?projectId=${encodeURIComponent(reportProject)}&type=${reportType}`}
                className="btn btn-primary w-full py-2"
              >
                <FileText size={15} /> Open / Download PDF Report
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Project Cards */}
      {projects.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center text-slate-400">
          <FolderKanban size={40} className="text-slate-300" />
          <p>
            {mode === "FINISHED"
              ? "No finished projects yet."
              : "No active projects yet. Create your first project (e.g. Boat 1 - Trip 01)!"}
          </p>
          {mode === "ACTIVE" && (
            <button type="button" onClick={() => setModalOpen(true)} className="btn btn-primary">
              <Plus size={16} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const profit = Number(p.sales_total || 0) - Number(p.expense_total || 0);
            return (
              <Link
                key={p.id}
                href={`/dashboard/projects/${p.id}`}
                className="card group flex flex-col justify-between p-5 transition hover:border-slate-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600">{p.name}</h3>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {!!p.connect_local && (
                        <span className="badge bg-indigo-50 text-indigo-700 ring-indigo-200">Local Sync</span>
                      )}
                      <span
                        className={`badge ${
                          p.status === "FINISHED"
                            ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
                            : "bg-blue-100 text-blue-800 ring-blue-200"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar size={12} /> {p.project_date}
                  </p>
                  {p.note && <p className="mt-2 line-clamp-2 text-xs text-slate-500">{p.note}</p>}
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Expenses ({p.expense_count || 0})</span>
                    <span className="font-semibold text-rose-600">{formatMoney(p.expense_total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sales ({p.sale_count || 0})</span>
                    <span className="font-semibold text-indigo-700">{formatMoney(p.sales_total)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-bold">
                    <span>Profit</span>
                    <span className={profit >= 0 ? "text-emerald-700" : "text-rose-600"}>{formatMoney(profit)}</span>
                  </div>
                  <p className="flex items-center justify-end gap-1 pt-1 text-xs font-semibold text-brand-600">
                    Open ledger <ArrowRight size={13} />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" onClick={() => setModalOpen(false)}>
          <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Create New Project</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form action={formAction} className="space-y-4">
              <div>
                <label className="label" htmlFor="p_name">Project Name</label>
                <input
                  id="p_name"
                  name="name"
                  className="input"
                  placeholder="e.g. Boat 1 - Trip 12 / Site A"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="p_date">Date</label>
                <input
                  id="p_date"
                  name="project_date"
                  type="date"
                  defaultValue={today}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="p_note">Note (optional)</label>
                <input id="p_note" name="note" className="input" placeholder="Trip / project details…" />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
                <input
                  type="checkbox"
                  name="connect_local"
                  className="mt-0.5 h-4 w-4 rounded accent-indigo-600"
                />
                <div className="text-xs">
                  <p className="font-semibold text-indigo-950">Connect with Local Stock (Local Stock සමඟ සම්බන්ධ කරන්න)</p>
                  <p className="mt-0.5 text-indigo-800/80">
                    Sales recorded in either this project or Local Stock will automatically appear in both.
                  </p>
                </div>
              </label>

              {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setModalOpen(false)} className="btn btn-outline">Cancel</button>
                <SubmitButton className="btn btn-primary" pendingText="Creating…">Create Project</SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

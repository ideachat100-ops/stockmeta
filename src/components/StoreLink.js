"use client";

import { useState } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";

export default function StoreLink({ slug, compact = false }) {
  const [copied, setCopied] = useState(false);
  const path = `/${slug}`;
  const copy = async () => {
    const url = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy your store link:", url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className={`flex items-center gap-1 ${compact ? "" : "rounded-xl border border-slate-200 bg-slate-50 p-1 pl-3"}`}>
      {!compact && <span className="flex-1 truncate font-mono text-xs text-slate-600">{path}</span>}
      <button type="button" onClick={copy} className="btn btn-outline btn-sm" title="Copy store link">
        {copied ? <Check size={14} /> : <Copy size={14} />} {compact ? (copied ? "Copied" : "Copy link") : ""}
      </button>
      <a href={path} target="_blank" className="btn btn-outline btn-sm" title="Open storefront">
        <ExternalLink size={14} /> {compact ? "View store" : ""}
      </a>
    </div>
  );
}

"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ label = "Print", className = "btn btn-primary" }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <Printer size={16} /> {label}
    </button>
  );
}

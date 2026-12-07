"use client";

import { useFormStatus } from "react-dom";

/** Submit button that asks for confirmation before submitting its parent form */
export default function ConfirmButton({ message = "Are you sure?", children, className = "btn btn-outline", name, value }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

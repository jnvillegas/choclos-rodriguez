"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  label,
  className = "btn-primary",
  disabled = false,
}: {
  children?: React.ReactNode;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={className}>
      {pending ? "Guardando..." : (label ?? children)}
    </button>
  );
}

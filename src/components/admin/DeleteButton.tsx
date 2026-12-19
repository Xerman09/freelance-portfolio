"use client";

import { useState, useTransition } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface DeleteButtonProps {
  id: string;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
  confirmMessage?: string;
  className?: string;
}

export default function DeleteButton({ id, onDelete, confirmMessage, className }: DeleteButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const executeDelete = () => {
    setErrorMsg(null);
    startTransition(async () => {
      try {
        const result = await onDelete(id);
        if (result.success) {
          setConfirming(false);
          router.refresh();
        } else {
          setErrorMsg(result.error || "Failed to delete item");
        }
      } catch (error) {
        console.error(error);
        setErrorMsg("An unexpected error occurred");
      }
    });
  };

  if (confirming) {
    return (
      <div className="inline-flex flex-wrap items-center gap-2">
        {confirmMessage && <span className="font-mono text-xs text-red-400">{confirmMessage}</span>}
        <button
          type="button"
          onClick={executeDelete}
          disabled={isPending}
          className="rounded-none border border-red-600 bg-red-600 px-3 py-1.5 font-mono text-xs font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Deleting…" : "Confirm Delete"}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setErrorMsg(null);
          }}
          disabled={isPending}
          className="rounded-none border border-rule-strong px-3 py-1.5 font-mono text-xs text-foreground hover:border-foreground transition-colors disabled:opacity-50 cursor-pointer"
        >
          Cancel
        </button>
        {errorMsg && <span className="font-mono text-xs text-red-400">{errorMsg}</span>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => (confirmMessage ? setConfirming(true) : executeDelete())}
      disabled={isPending}
      aria-label="Delete item"
      className={
        className ||
        "rounded-none min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 border border-red-600/40 text-red-500 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
      }
      title="Delete"
    >
      {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
    </button>
  );
}

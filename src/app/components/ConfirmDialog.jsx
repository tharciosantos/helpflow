import { useRef } from "react";
import { createPortal } from "react-dom";
import useFocusTrap from "./useFocusTrap";

export default function ConfirmDialog({
  open,
  title = "Confirmar ação",
  description = "Tem certeza que deseja continuar?",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  confirming = false,
}) {
  const dialogRef = useRef(null);
  // Item 10: modal de verdade — Tab fica entre a sobreposição, Cancelar e
  // Confirmar, e o foco volta ao botão "Excluir" que abriu o diálogo. A
  // sobreposição fica fora de `aria-modal` para não capturar o foco inicial.
  useFocusTrap({ active: Boolean(open), containerRef: dialogRef, returnFocusTo: null });

  if (!open) return null;

  // O trap escuta o Tab no documento; a sobreposição e o cartão vivem sob
  // este nó, que também recebe foco quando não há nenhum focável.
  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel?.();
      }}
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={onCancel}
        className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="relative w-full max-w-sm rounded-2xl border border-border-default bg-surface p-5 shadow-sm"
      >
        <h2 id="confirm-dialog-title" className="text-base font-bold text-text-primary">{title}</h2>
        <p className="mt-1.5 text-sm text-text-secondary">{description}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={confirming}
            className="rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-text-primary hover:bg-hover disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            autoFocus
            className="rounded-lg bg-danger px-3.5 py-2 text-sm font-semibold text-danger-foreground hover:bg-danger-hover disabled:opacity-50"
          >
            {confirming ? "Excluindo..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

import React from "react";
export default function FormDraftNotice({
  draft,
  onDiscard,
  disabled = false,
  className = "",
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 text-xs ${className}`}
    >
      <span role="status">
        {draft.error
          ? "Não foi possível guardar o rascunho neste navegador."
          : draft.saved
            ? draft.restored
              ? "Rascunho recuperado. Alterações guardadas neste navegador."
              : "Rascunho guardado neste navegador."
            : "O preenchimento é guardado automaticamente neste navegador."}
      </span>
      {(draft.saved || draft.restored) && (
        <button
          type="button"
          className="underline underline-offset-2"
          disabled={disabled}
          onClick={onDiscard || draft.discard}
        >
          Descartar rascunho
        </button>
      )}
    </div>
  );
}

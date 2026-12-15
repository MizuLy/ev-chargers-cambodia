import { useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { iconButton } from "./ui";

// the browser's own modal dialog: focus stays inside and Escape closes it. A bottom sheet on phones.
export default function Dialog({ title, onClose, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="bottom-0 top-auto m-0 w-full max-w-full rounded-t-[28px] bg-white p-0 font-instrumentsans text-ink backdrop:bg-ink/40 md:top-0 md:m-auto md:w-[42rem] md:rounded-[28px]"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-3 p-4 pb-3 md:p-5 md:pb-3">
          <h2 className="min-w-0 break-words font-display text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={iconButton}>
            <LuX aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 pb-3 md:px-5">{children}</div>
        {/* phones: full-width buttons, the main one nearest the thumb */}
        <div className="flex flex-col-reverse gap-2 p-4 pt-3 md:flex-row md:justify-end md:p-5 md:pt-3">{footer}</div>
      </div>
    </dialog>
  );
}

import { X } from "lucide-react";
import type { ReactNode } from "react";

interface ReusableModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export default function ReusableModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
}: ReusableModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white p-5 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                {icon}
              </div>
            )}

            <div>
              <h3 className="font-bold text-lg text-gray-900">{title}</h3>
              {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="sticky bottom-0 bg-white p-5 border-t border-gray-200">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
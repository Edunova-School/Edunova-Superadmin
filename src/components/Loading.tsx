
import { LoaderCircle } from "lucide-react";

interface LoadingSpinnerProps {
  size?: number;
  text?: string;
  className?: string;
}

export const LoadingSpinner = ({
  size = 22,
  text,
  className = "",
}: LoadingSpinnerProps) => {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <LoaderCircle
        size={size}
        className="animate-spin text-red-700"
      />

      {text && (
        <span className="text-sm text-gray-500">
          {text}
        </span>
      )}
    </div>
  );
};


// Full-page loading
export const PageLoading = ({
  text = "Loading page...",
}: {
  text?: string;
}) => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <LoadingSpinner size={34} />
      <p className="text-sm font-medium text-gray-600">{text}</p>
    </div>
  );
};


// Section loading
export const SectionLoading = ({
  text = "Loading...",
  className = "",
}: {
  text?: string;
  className?: string;
}) => {
  return (
    <div
      className={`flex min-h-[160px] items-center justify-center rounded-xl ${className}`}
    >
      <LoadingSpinner size={24} text={text} />
    </div>
  );
};

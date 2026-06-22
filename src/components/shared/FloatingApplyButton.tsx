import { useNavigate, useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { FileText } from 'lucide-react';

interface FloatingApplyButtonProps {
  course: string;
  type: string;
}

const FloatingApplyButton = ({ course, type }: FloatingApplyButtonProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[10000]">
      <button
        onClick={() =>
          navigate(`/apply?course=${encodeURIComponent(course)}&type=${type}`, {
            state: {
              fromProgram: {
                path: location.pathname + location.search,
                title: course,
              },
            },
          })
        }
        className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-full shadow-lg shadow-primary/25 transition-all duration-300 hover:scale-105 group"
        aria-label="Apply Now"
      >
        <FileText size={14} />
        <span>Apply Now</span>
      </button>
    </div>,
    document.body,
  );
};

export default FloatingApplyButton;

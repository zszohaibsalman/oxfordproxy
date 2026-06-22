import { getRegistrationDeadline } from '@/utils/deadline';

const NewsTicker = () => {
  const deadline = getRegistrationDeadline();
  return (
    <div className="bg-primary text-primary-foreground text-[10px] md:text-xs py-2 overflow-hidden relative shadow-sm z-20 print:hidden">
      <div className="animate-marquee whitespace-nowrap inline-flex gap-16 font-medium tracking-wide">
        <span>📢 Admissions Open for September 2026 Intake — Apply Before {deadline}!</span>
        <span>•</span>
        <span>🏆 Oxford Skills Center Ranked Top Vocational Institute 2025.</span>
        <span>•</span>
        <span>🚀 New: Advanced AI & Cyber Security Diplomas Launched.</span>
        <span>•</span>
        <span>📅 Event: "Tech Careers of Tomorrow" - Join us on Nov 12th.</span>
        <span>•</span>
        <span>💡 Over 1500+ New Certificate Courses Available Now.</span>
        <span>•</span>
        <span>✨ Explore our new Training Programs in Industrial Safety and HSE.</span>
      </div>
    </div>
  );
};

export default NewsTicker;

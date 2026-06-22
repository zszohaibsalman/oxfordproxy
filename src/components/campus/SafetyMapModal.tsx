import { ReactNode, useState } from 'react';
import { Shield, Phone, Footprints, MapPin } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface Props {
  children: ReactNode;
}

type Mode = 'boxes' | 'routes';

const pins = [
  { id: 1, name: 'Main Quad Blue Light', x: 28, y: 32 },
  { id: 2, name: 'Library North Entrance', x: 62, y: 22 },
  { id: 3, name: 'Science Block Crosswalk', x: 75, y: 58 },
  { id: 4, name: 'Residence Hall A', x: 18, y: 70 },
  { id: 5, name: 'Sports Complex Gate', x: 50, y: 80 },
  { id: 6, name: 'Student Union Plaza', x: 45, y: 48 },
];

const routes = [
  { id: 'r1', d: 'M 18,70 Q 30,55 45,48 T 62,22' },
  { id: 'r2', d: 'M 28,32 Q 40,40 45,48 T 75,58' },
  { id: 'r3', d: 'M 50,80 Q 48,65 45,48' },
];

const SafetyMapModal = ({ children }: Props) => {
  const [mode, setMode] = useState<Mode>('boxes');
  const [active, setActive] = useState<number | null>(null);

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={10}
        collisionPadding={16}
        className="w-[min(92vw,520px)] p-0 rounded-2xl border-slate-200 bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 p-4 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
            <Shield size={16} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Campus Safety Map</h3>
            <p className="text-[11px] text-slate-500">Blue Light Stations · Safe Walk Routes · 24/7</p>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="inline-flex rounded-full bg-slate-100 p-1 text-[11px] font-semibold">
            <button
              onClick={() => setMode('boxes')}
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition ${
                mode === 'boxes' ? 'bg-white shadow text-blue-700' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Phone size={11} /> Call Boxes
            </button>
            <button
              onClick={() => setMode('routes')}
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition ${
                mode === 'routes' ? 'bg-white shadow text-emerald-700' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Footprints size={11} /> Safe Walk Routes
            </button>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-[radial-gradient(ellipse_at_center,_#e0f2fe,_#f1f5f9)] aspect-[16/10]">
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="grid-safety" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#cbd5e1" strokeWidth="0.2" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid-safety)" />
              <rect x="20" y="20" width="18" height="14" fill="#cbd5e1" opacity="0.6" rx="1" />
              <rect x="55" y="15" width="20" height="12" fill="#cbd5e1" opacity="0.6" rx="1" />
              <rect x="68" y="50" width="18" height="16" fill="#cbd5e1" opacity="0.6" rx="1" />
              <rect x="10" y="62" width="18" height="14" fill="#cbd5e1" opacity="0.6" rx="1" />
              <rect x="40" y="72" width="20" height="14" fill="#cbd5e1" opacity="0.6" rx="1" />
              <rect x="38" y="40" width="16" height="12" fill="#cbd5e1" opacity="0.6" rx="1" />

              {mode === 'routes' &&
                routes.map((r) => (
                  <path
                    key={r.id}
                    d={r.d}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="0.8"
                    strokeDasharray="1.5 1.5"
                    className="animate-pulse"
                  />
                ))}
            </svg>

            {pins.map((p) => (
              <button
                key={p.id}
                onClick={() => setActive(p.id === active ? null : p.id)}
                className="absolute -translate-x-1/2 -translate-y-full group"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-label={p.name}
              >
                <div className={`relative ${mode === 'boxes' ? 'text-blue-600' : 'text-emerald-600'}`}>
                  <MapPin
                    size={22}
                    className="drop-shadow-md transition group-hover:scale-125"
                    fill="currentColor"
                    strokeWidth={1}
                    stroke="white"
                  />
                  <span className={`absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${mode === 'boxes' ? 'bg-blue-300' : 'bg-emerald-300'} animate-ping`} />
                </div>
                {active === p.id && (
                  <div className="absolute left-1/2 -translate-x-1/2 mt-1 whitespace-nowrap bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-lg">
                    {p.name}
                  </div>
                )}
              </button>
            ))}

            <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur rounded-md px-2 py-1 text-[10px] font-medium text-slate-700 border border-slate-200 flex items-center gap-2">
              <span className="flex items-center gap-1">
                <MapPin size={10} className={mode === 'boxes' ? 'text-blue-600' : 'text-emerald-600'} fill="currentColor" />
                {mode === 'boxes' ? `${pins.length} Call Boxes` : 'Safe Walk Paths'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            In a real emergency call <span className="font-bold text-slate-700">999</span> or campus security at{' '}
            <span className="font-bold text-slate-700">+44 1865 000 000</span>.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default SafetyMapModal;

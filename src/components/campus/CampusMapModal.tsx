import { useEffect, useState } from 'react';
import { Map as MapIcon, Coffee, BookOpen, Car, CalendarDays, type LucideIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export type LayerKey = 'quiet' | 'coffee' | 'parking' | 'events';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialLayers?: LayerKey[];
}

const LAYERS: {
  key: LayerKey;
  label: string;
  color: string;
  bg: string;
  ring: string;
  icon: LucideIcon;
}[] = [
  { key: 'quiet', label: 'Quiet Zones', color: 'text-violet-600', bg: 'bg-violet-500', ring: 'ring-violet-300', icon: BookOpen },
  { key: 'coffee', label: 'Coffee', color: 'text-amber-700', bg: 'bg-amber-500', ring: 'ring-amber-300', icon: Coffee },
  { key: 'parking', label: 'Parking', color: 'text-sky-700', bg: 'bg-sky-500', ring: 'ring-sky-300', icon: Car },
  { key: 'events', label: 'Events', color: 'text-rose-700', bg: 'bg-rose-500', ring: 'ring-rose-300', icon: CalendarDays },
];

const POIS: { id: string; layer: LayerKey; name: string; x: number; y: number }[] = [
  { id: 'q1', layer: 'quiet', name: 'Bodleian Reading Room', x: 28, y: 30 },
  { id: 'q2', layer: 'quiet', name: 'Silent Study Loft', x: 70, y: 60 },
  { id: 'q3', layer: 'quiet', name: 'Garden Pavilion', x: 18, y: 72 },
  { id: 'c1', layer: 'coffee', name: 'Common Grounds Café', x: 45, y: 24 },
  { id: 'c2', layer: 'coffee', name: 'The Daily Grind', x: 62, y: 46 },
  { id: 'c3', layer: 'coffee', name: 'Quad Espresso Bar', x: 32, y: 58 },
  { id: 'p1', layer: 'parking', name: 'North Visitor Lot', x: 12, y: 18 },
  { id: 'p2', layer: 'parking', name: 'East Bike Park', x: 82, y: 32 },
  { id: 'p3', layer: 'parking', name: 'South EV Charging', x: 55, y: 84 },
  { id: 'e1', layer: 'events', name: 'Main Auditorium', x: 50, y: 50 },
  { id: 'e2', layer: 'events', name: 'Innovation Hall', x: 78, y: 74 },
  { id: 'e3', layer: 'events', name: 'Open-Air Stage', x: 38, y: 78 },
];

const CampusMapModal = ({ open, onOpenChange, initialLayers }: Props) => {
  const [active, setActive] = useState<Set<LayerKey>>(new Set());
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActive(new Set(initialLayers && initialLayers.length > 0 ? initialLayers : (['quiet', 'coffee', 'parking', 'events'] as LayerKey[])));
    }
  }, [open, initialLayers]);

  const toggle = (k: LayerKey) =>
    setActive((prev) => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });

  const visible = POIS.filter((p) => active.has(p.layer));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-white">
        <DialogHeader className="p-5 border-b border-slate-200">
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            <MapIcon size={18} className="text-blue-600" /> Interactive Campus Map
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Toggle layers to highlight study rooms, coffee shops, parking spots, and event halls.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {LAYERS.map((l) => {
              const on = active.has(l.key);
              const Icon = l.icon;
              return (
                <button
                  key={l.key}
                  onClick={() => toggle(l.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    on
                      ? `${l.bg} text-white border-transparent shadow-sm`
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                  aria-pressed={on}
                >
                  <Icon size={12} /> {l.label}
                </button>
              );
            })}
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-[radial-gradient(ellipse_at_center,_#ecfeff,_#eef2ff)] aspect-[16/9]">
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="grid-campus" width="8" height="8" patternUnits="userSpaceOnUse">
                  <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#cbd5e1" strokeWidth="0.15" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid-campus)" />
              {/* Paths */}
              <path d="M 0,50 Q 30,40 50,50 T 100,55" stroke="#94a3b8" strokeWidth="0.4" fill="none" strokeDasharray="1 1" />
              <path d="M 50,0 Q 55,40 50,50 T 45,100" stroke="#94a3b8" strokeWidth="0.4" fill="none" strokeDasharray="1 1" />
              {/* Buildings */}
              <rect x="22" y="20" width="16" height="14" fill="#cbd5e1" opacity="0.55" rx="1" />
              <rect x="58" y="14" width="20" height="14" fill="#cbd5e1" opacity="0.55" rx="1" />
              <rect x="65" y="52" width="18" height="16" fill="#cbd5e1" opacity="0.55" rx="1" />
              <rect x="10" y="60" width="18" height="18" fill="#cbd5e1" opacity="0.55" rx="1" />
              <rect x="42" y="72" width="20" height="14" fill="#cbd5e1" opacity="0.55" rx="1" />
              <rect x="44" y="42" width="14" height="14" fill="#cbd5e1" opacity="0.55" rx="1" />
              {/* Greens */}
              <circle cx="50" cy="50" r="6" fill="#bbf7d0" opacity="0.7" />
              <circle cx="20" cy="45" r="3" fill="#bbf7d0" opacity="0.7" />
              <circle cx="80" cy="40" r="3.5" fill="#bbf7d0" opacity="0.7" />
            </svg>

            {visible.map((p) => {
              const layer = LAYERS.find((l) => l.key === p.layer)!;
              const Icon = layer.icon;
              const isHover = hovered === p.id;
              return (
                <button
                  key={p.id}
                  onMouseEnter={() => setHovered(p.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(p.id)}
                  onBlur={() => setHovered(null)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-label={p.name}
                >
                  <span
                    className={`relative flex items-center justify-center w-7 h-7 rounded-full ${layer.bg} text-white shadow-md ring-4 ${layer.ring} ring-opacity-40 transition group-hover:scale-110`}
                  >
                    <Icon size={13} />
                    <span className={`absolute inset-0 rounded-full ${layer.bg} opacity-60 animate-ping`} />
                  </span>
                  {isHover && (
                    <span className="absolute left-1/2 -translate-x-1/2 -top-7 whitespace-nowrap bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-lg">
                      {p.name}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur rounded-md px-2 py-1.5 text-[10px] font-medium text-slate-600 border border-slate-200">
              {visible.length} points · {active.size} layer{active.size === 1 ? '' : 's'}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {LAYERS.map((l) => {
              const count = POIS.filter((p) => p.layer === l.key).length;
              const on = active.has(l.key);
              return (
                <div
                  key={l.key}
                  className={`rounded-lg border p-2.5 text-xs transition ${
                    on ? 'border-slate-300 bg-slate-50' : 'border-slate-200 bg-white opacity-60'
                  }`}
                >
                  <div className={`flex items-center gap-1.5 font-semibold ${l.color}`}>
                    <span className={`w-2 h-2 rounded-full ${l.bg}`} /> {l.label}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{count} locations</div>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CampusMapModal;

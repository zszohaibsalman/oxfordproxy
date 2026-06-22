import { useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Utensils, Leaf, Wheat, Beef, Coffee, Clock } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DIETARY_TAGS = [
  { label: 'All', icon: Utensils },
  { label: 'Vegan Options', icon: Leaf },
  { label: 'Halal', icon: Beef },
  { label: 'Gluten-Free', icon: Wheat },
];

const MENUS = [
  {
    meal: 'Breakfast',
    time: '7:00 – 10:00',
    items: [
      { name: 'Overnight Oats with Berries', tags: ['Vegan Options', 'Gluten-Free'], kcal: 320 },
      { name: 'Halal Chicken Sausage Wrap', tags: ['Halal'], kcal: 450 },
      { name: 'Avocado Sourdough Toast', tags: ['Vegan Options'], kcal: 380 },
    ],
  },
  {
    meal: 'Lunch',
    time: '12:00 – 14:30',
    items: [
      { name: 'Mediterranean Grain Bowl', tags: ['Vegan Options', 'Gluten-Free'], kcal: 540 },
      { name: 'Halal Lamb Kofta with Rice', tags: ['Halal'], kcal: 680 },
      { name: 'Roast Veg & Quinoa Salad', tags: ['Vegan Options', 'Gluten-Free'], kcal: 420 },
    ],
  },
  {
    meal: 'Dinner',
    time: '17:30 – 21:00',
    items: [
      { name: 'Thai Green Curry (Tofu)', tags: ['Vegan Options', 'Gluten-Free'], kcal: 600 },
      { name: 'Halal Beef Stir Fry', tags: ['Halal'], kcal: 720 },
      { name: 'Stone-Baked Margherita Pizza', tags: [], kcal: 650 },
    ],
  },
];

export default function SmartDiningModal({ open, onOpenChange }: Props) {
  const [filter, setFilter] = useState<string>('All');

  const matches = (tags: string[]) => filter === 'All' || tags.includes(filter);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Utensils className="text-orange-500" size={20} /> Smart Dining — Today's Menus
          </DialogTitle>
          <DialogDescription>
            Live menus with nutritional info. Filter by dietary preference.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 mt-2">
          {DIETARY_TAGS.map(({ label, icon: Icon }) => {
            const active = filter === label;
            return (
              <button
                key={label}
                onClick={() => setFilter(label)}
                className={`text-xs px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-muted text-foreground border-border hover:border-primary/50 hover:-translate-y-0.5'
                }`}
              >
                <Icon size={12} /> {label}
              </button>
            );
          })}
        </div>

        <div className="space-y-5 mt-4">
          {MENUS.map((m) => {
            const visible = m.items.filter((i) => matches(i.tags));
            if (visible.length === 0) return null;
            return (
              <div key={m.meal} className="border border-border rounded-xl p-4 bg-card">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-foreground flex items-center gap-2">
                    <Coffee size={16} className="text-orange-500" /> {m.meal}
                  </h4>
                  <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
                    <Clock size={10} /> {m.time}
                  </span>
                </div>
                <ul className="divide-y divide-border">
                  {visible.map((item) => (
                    <li key={item.name} className="py-2 flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-foreground">{item.name}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.tags.map((t) => (
                            <span
                              key={t}
                              className="text-[9px] bg-muted px-1.5 py-0.5 rounded border border-border"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                        {item.kcal} kcal
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

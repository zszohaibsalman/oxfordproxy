import { useMemo, useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Gamepad2, Users, Cpu, Mic, Trophy, Music, Camera, Globe, Search,
  Code2, Brain, Film, Crown, Drama, Palette, BookOpen, Rocket, Leaf,
  HeartHandshake, Calculator, FlaskConical, Languages, Newspaper, Bike,
  Dumbbell, Waves, Coffee, ChefHat, Sparkles, Lightbulb, Atom, PenTool,
} from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Category = 'Tech' | 'Sports' | 'Arts & Culture' | 'Academic' | 'Volunteering';

const CLUBS: { name: string; members: number; icon: any; color: string; category: Category }[] = [
  { name: 'Coding Club', members: 142, icon: Code2, color: 'bg-blue-100 text-blue-700', category: 'Tech' },
  { name: 'AI Research Group', members: 88, icon: Brain, color: 'bg-indigo-100 text-indigo-700', category: 'Tech' },
  { name: 'Robotics Society', members: 84, icon: Cpu, color: 'bg-blue-100 text-blue-700', category: 'Tech' },
  { name: 'Esports League', members: 120, icon: Gamepad2, color: 'bg-emerald-100 text-emerald-700', category: 'Tech' },
  { name: 'Cybersecurity Guild', members: 56, icon: Atom, color: 'bg-slate-100 text-slate-700', category: 'Tech' },
  { name: 'Game Dev Studio', members: 49, icon: Rocket, color: 'bg-violet-100 text-violet-700', category: 'Tech' },

  { name: 'Cricket Club', members: 78, icon: Trophy, color: 'bg-orange-100 text-orange-700', category: 'Sports' },
  { name: 'Football Society', members: 134, icon: Trophy, color: 'bg-green-100 text-green-700', category: 'Sports' },
  { name: 'Athletics Union', members: 95, icon: Dumbbell, color: 'bg-red-100 text-red-700', category: 'Sports' },
  { name: 'Swimming Squad', members: 41, icon: Waves, color: 'bg-cyan-100 text-cyan-700', category: 'Sports' },
  { name: 'Cycling Club', members: 33, icon: Bike, color: 'bg-lime-100 text-lime-700', category: 'Sports' },
  { name: 'Chess Club', members: 67, icon: Crown, color: 'bg-zinc-100 text-zinc-700', category: 'Sports' },

  { name: 'Film Society', members: 72, icon: Film, color: 'bg-rose-100 text-rose-700', category: 'Arts & Culture' },
  { name: 'Drama & Theater', members: 58, icon: Drama, color: 'bg-fuchsia-100 text-fuchsia-700', category: 'Arts & Culture' },
  { name: 'Music & Choir', members: 48, icon: Music, color: 'bg-pink-100 text-pink-700', category: 'Arts & Culture' },
  { name: 'Photography Club', members: 37, icon: Camera, color: 'bg-amber-100 text-amber-700', category: 'Arts & Culture' },
  { name: 'Painting & Sketch', members: 29, icon: Palette, color: 'bg-orange-100 text-orange-700', category: 'Arts & Culture' },
  { name: 'Creative Writing', members: 44, icon: PenTool, color: 'bg-purple-100 text-purple-700', category: 'Arts & Culture' },
  { name: 'International Society', members: 156, icon: Globe, color: 'bg-cyan-100 text-cyan-700', category: 'Arts & Culture' },
  { name: 'Culinary Circle', members: 52, icon: ChefHat, color: 'bg-yellow-100 text-yellow-700', category: 'Arts & Culture' },

  { name: 'Debate Club', members: 62, icon: Mic, color: 'bg-purple-100 text-purple-700', category: 'Academic' },
  { name: 'Entrepreneurship Cell', members: 91, icon: Lightbulb, color: 'bg-amber-100 text-amber-700', category: 'Academic' },
  { name: 'Maths Society', members: 38, icon: Calculator, color: 'bg-blue-100 text-blue-700', category: 'Academic' },
  { name: 'Science Lab', members: 46, icon: FlaskConical, color: 'bg-teal-100 text-teal-700', category: 'Academic' },
  { name: 'Languages Forum', members: 54, icon: Languages, color: 'bg-emerald-100 text-emerald-700', category: 'Academic' },
  { name: 'Literature Circle', members: 31, icon: BookOpen, color: 'bg-stone-100 text-stone-700', category: 'Academic' },
  { name: 'Student Press', members: 27, icon: Newspaper, color: 'bg-gray-100 text-gray-700', category: 'Academic' },

  { name: 'Eco-Warriors', members: 73, icon: Leaf, color: 'bg-green-100 text-green-700', category: 'Volunteering' },
  { name: 'Volunteering Network', members: 71, icon: Users, color: 'bg-rose-100 text-rose-700', category: 'Volunteering' },
  { name: 'Community Outreach', members: 59, icon: HeartHandshake, color: 'bg-pink-100 text-pink-700', category: 'Volunteering' },
  { name: 'Café Collective', members: 24, icon: Coffee, color: 'bg-amber-100 text-amber-700', category: 'Volunteering' },
  { name: 'Wellbeing Allies', members: 36, icon: Sparkles, color: 'bg-violet-100 text-violet-700', category: 'Volunteering' },
];

const CATEGORIES: Array<'All' | Category> = ['All', 'Tech', 'Sports', 'Arts & Culture', 'Academic', 'Volunteering'];
const PAGE_SIZE = 12;

export default function StudentLifeModal({ open, onOpenChange }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | Category>('All');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CLUBS.filter((c) => {
      const matchCat = category === 'All' || c.category === category;
      const matchQuery = !q || c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, category]);

  const shown = filtered.slice(0, visible);

  const reset = (next: () => void) => {
    next();
    setVisible(PAGE_SIZE);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gamepad2 className="text-purple-500" size={20} /> Clubs & Societies
          </DialogTitle>
          <DialogDescription>
            Browse 50+ active student-run clubs. Hover a card to learn more, click to express interest.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => reset(() => setQuery(e.target.value))}
              placeholder="Search clubs..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  onClick={() => reset(() => setCategory(cat))}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="mt-6 p-6 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
            No clubs match your search.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
            {shown.map(({ name, members, icon: Icon, color, category: cat }) => (
              <button
                key={name}
                className="text-left p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-md transition-all group"
                title={`${name} — ${members} active members`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${color}`}>
                  <Icon size={18} />
                </div>
                <h4 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                  {name}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {members} members · {cat}
                </p>
              </button>
            ))}
          </div>
        )}

        {visible < filtered.length && (
          <div className="mt-4 flex justify-center">
            <button
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="px-5 py-2 rounded-full text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
            >
              Load More ({filtered.length - visible} remaining)
            </button>
          </div>
        )}

        <div className="mt-4 p-3 rounded-lg bg-muted border border-border text-xs text-muted-foreground">
          Can't find your interest? Email{' '}
          <a href="mailto:admissions@oxfordskillscenter.co.uk" className="text-primary font-medium hover:underline">
            admissions@oxfordskillscenter.co.uk
          </a>{' '}
          to propose a new society.
        </div>
      </DialogContent>
    </Dialog>
  );
}

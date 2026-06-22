import { useState, useMemo } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { allCoursesMaster, type MasterCourse } from '@/data/allCoursesMaster';

interface CourseComboboxProps {
  value: string;
  onSelect: (course: MasterCourse) => void;
  className?: string;
  placeholder?: string;
}

export function CourseCombobox({ value, onSelect, className, placeholder = 'Search and select a course...' }: CourseComboboxProps) {
  const [open, setOpen] = useState(false);

  // Group by category for nicer browsing
  const grouped = useMemo(() => {
    const map = new Map<string, MasterCourse[]>();
    for (const c of allCoursesMaster) {
      if (!map.has(c.category)) map.set(c.category, []);
      map.get(c.category)!.push(c);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full border border-border rounded-md p-2.5 text-sm bg-background text-left flex items-center justify-between gap-2 hover:border-primary focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors',
            className,
          )}
        >
          <span className={cn('truncate', !value && 'text-muted-foreground')}>
            {value || placeholder}
          </span>
          <ChevronsUpDown className="shrink-0 opacity-50" size={14} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-popover z-50" align="start">
        <Command shouldFilter={true}>
          <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <CommandInput placeholder="Type to search courses..." className="h-10 border-0 focus:ring-0" />
          </div>
          <CommandList className="max-h-72">
            <CommandEmpty>No course found.</CommandEmpty>
            {grouped.map(([category, items]) => (
              <CommandGroup key={category} heading={`${category}s (${items.length})`}>
                {items.map((c) => (
                  <CommandItem
                    key={c.code}
                    value={`${c.title} ${c.code} ${c.level}`}
                    onSelect={() => {
                      onSelect(c);
                      setOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn('mr-2 h-4 w-4', value === c.title ? 'opacity-100' : 'opacity-0')}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{c.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {c.code} · {c.level} · {c.duration}
                      </p>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

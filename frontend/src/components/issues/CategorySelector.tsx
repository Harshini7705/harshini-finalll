import { cn } from "@/lib/utils";
import { useI18n, getCategoryLabel, getCategoryDesc } from "@/hooks/use-i18n";

interface Category {
  id: string;
  label: string;
  icon: string;
  description: string;
}

const categories: Category[] = [
  { id: "roads", label: "Roads & Potholes", icon: "🛣️", description: "Road damage, potholes, cracks" },
  { id: "water", label: "Water Supply", icon: "💧", description: "Leakage, contamination, no supply" },
  { id: "electricity", label: "Electricity", icon: "⚡", description: "Power outage, faulty wiring" },
  { id: "sanitation", label: "Sanitation", icon: "🗑️", description: "Garbage, waste management" },
  { id: "streetlights", label: "Street Lights", icon: "💡", description: "Broken or non-functional lights" },
  { id: "drainage", label: "Drainage", icon: "🌊", description: "Clogged drains, flooding" },
  { id: "parks", label: "Parks & Gardens", icon: "🌳", description: "Maintenance, broken equipment" },
  { id: "traffic", label: "Traffic", icon: "🚦", description: "Traffic signals, road safety" },
  { id: "environment", label: "Environment", icon: "🌍", description: "Pollution, green spaces" },
  { id: "animal control", label: "Animal Control", icon: "🐕", description: "Stray animals, wildlife" },
  { id: "other", label: "Other", icon: "📋", description: "Other civic issues" },
];

interface CategorySelectorProps {
  selected: string | null;
  onSelect: (categoryId: string) => void;
}

export function CategorySelector({ selected, onSelect }: CategorySelectorProps) {
  const { language } = useI18n();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" translate="no">
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelect(category.id)}
          className={cn(
            "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 text-center",
            selected === category.id
              ? "border-primary bg-primary/5 shadow-md"
              : "border-border bg-card hover:border-primary/50 hover:bg-secondary"
          )}
        >
          <span className="text-3xl">{category.icon}</span>
          <div>
            <p className="font-medium text-sm text-foreground">{getCategoryLabel(category.id, language)}</p>
            <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">{getCategoryDesc(category.id, language)}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

export { categories };

import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  color: string;
  description: string;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
}: StatCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition">

      <div className="flex items-center justify-between">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={23} />
        </div>

      </div>

      <h3 className="text-3xl font-bold text-slate-900 mt-4">
        {value}
      </h3>

      <p className="text-xs text-slate-500 mt-3">
        {description}
      </p>

    </div>
  );
}
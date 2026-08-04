import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  icon: LucideIcon;
  value: string;
  label: string;
  description: string;
  dark?: boolean;
};

export function StatCard({ icon: Icon, value, label, description, dark = false }: StatCardProps) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-card border p-6 ${
        dark
          ? "border-white/10 bg-white/5"
          : "border-surface-border bg-white shadow-soft"
      }`}
    >
      <div
        className={`inline-flex h-11 w-11 items-center justify-center rounded-btn ${
          dark ? "bg-orange/20 text-orange-light" : "bg-orange/10 text-orange-dark"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.2} />
      </div>
      <div className={`text-3xl font-bold tracking-tight ${dark ? "text-white" : "text-navy-900"}`}>
        {value}
      </div>
      <div className={`text-sm font-semibold ${dark ? "text-white/90" : "text-navy-800"}`}>
        {label}
      </div>
      <p className={`text-sm leading-relaxed ${dark ? "text-white/55" : "text-navy-500"}`}>
        {description}
      </p>
    </div>
  );
}

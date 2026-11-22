import * as React from "react";
import { Card, CardContent } from "@/components/ui";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    positive?: boolean;
    neutral?: boolean;
  };
  progress?: {
    value: number; // 0 to 100
    colorClass?: string;
  };
  badge?: {
    label: string;
    variant?: "default" | "warning" | "danger" | "success" | "purple";
  };
  gradient?: string;
}

export function KPICard({
  title,
  value,
  subtitle,
  icon,
  trend,
  progress,
  badge,
  gradient = "from-slate-50 to-white",
}: KPICardProps) {
  const badgeClasses = {
    default: "bg-blue-100 text-blue-800 border-blue-200",
    warning: "bg-amber-100 text-amber-800 border-amber-200",
    danger: "bg-red-100 text-red-800 border-red-200",
    success: "bg-emerald-100 text-emerald-800 border-emerald-200",
    purple: "bg-purple-100 text-purple-800 border-purple-200",
  };

  return (
    <Card
      className={`border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 bg-gradient-to-br ${gradient} rounded-2xl overflow-hidden`}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              {title}
            </span>
            <div className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
              {value}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="h-11 w-11 rounded-xl bg-white shadow-xs border border-slate-200/60 flex items-center justify-center text-slate-700">
              {icon}
            </div>
            {badge && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  badgeClasses[badge.variant || "default"]
                }`}
              >
                {badge.label}
              </span>
            )}
          </div>
        </div>

        {/* Progress bar if applicable */}
        {progress !== undefined && (
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] text-slate-500 font-medium">
              <span>Occupancy</span>
              <span>{Math.round(progress.value)}%</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progress.colorClass ||
                  (progress.value >= 85
                    ? "bg-red-500"
                    : progress.value >= 65
                    ? "bg-amber-500"
                    : "bg-emerald-500")
                }`}
                style={{ width: `${Math.min(100, Math.max(0, progress.value))}%` }}
              />
            </div>
          </div>
        )}

        {/* Bottom subtitle / trend */}
        {(subtitle || trend) && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{subtitle}</span>
            {trend && (
              <span
                className={`inline-flex items-center gap-0.5 font-medium ${
                  trend.neutral
                    ? "text-slate-500"
                    : trend.positive
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {trend.neutral ? (
                  <Minus className="h-3 w-3" />
                ) : trend.positive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {trend.value}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

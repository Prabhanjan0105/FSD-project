"use client";

export function ParkingLegend() {
  const items = [
    {
      color: "bg-emerald-500",
      border: "border-emerald-600",
      label: "Available",
      emoji: "🟢",
    },
    {
      color: "bg-red-500",
      border: "border-red-600",
      label: "Occupied",
      emoji: "🔴",
    },
    {
      color: "bg-amber-400",
      border: "border-amber-500",
      label: "Reserved",
      emoji: "🟡",
    },
    {
      color: "bg-gray-400",
      border: "border-gray-500",
      label: "Out of Service",
      emoji: "⚫",
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Legend
      </span>
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <div
            className={`h-4 w-7 rounded-sm border ${item.color} ${item.border}`}
          />
          <span className="text-xs font-medium text-slate-600">
            {item.emoji} {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

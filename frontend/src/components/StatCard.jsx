import React from 'react';

export default function StatCard({ title, value, subtext, icon: Icon, colorClass = 'brand-blue' }) {
  const colorMap = {
    blue: 'border-brand-blue/30 text-brand-blue bg-brand-blue-light/30',
    teal: 'border-brand-teal/30 text-brand-teal bg-brand-teal-light/30',
    purple: 'border-brand-purple/30 text-brand-purple bg-brand-purple-light/30',
    amber: 'border-brand-amber/30 text-brand-amber bg-brand-amber-light/30',
    red: 'border-brand-red/30 text-brand-red bg-brand-red-light/30',
  };

  const badgeColor = colorMap[colorClass] || colorMap.blue;

  return (
    <div className="bg-white border border-brand-border/40 rounded-xl p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 flex items-start gap-4">
      <div className={`p-3 rounded-lg border ${badgeColor}`}>
        <Icon className="w-5 h-5 stroke-[2]" />
      </div>
      <div>
        <h3 className="text-xs font-mono uppercase tracking-wider text-brand-text-muted">
          {title}
        </h3>
        <p className="text-2xl font-semibold text-brand-text mt-1">
          {value}
        </p>
        {subtext && (
          <p className="text-xs text-brand-text-muted mt-0.5">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );
}

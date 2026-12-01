import React from 'react';

/** Marks example data shipped with the app, so nobody mistakes it for real reports. */
export default function SampleChip() {
  return (
    <span className="inline-block text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-200 border border-violet-500/30">
      Example
    </span>
  );
}

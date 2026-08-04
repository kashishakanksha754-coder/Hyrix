type Row = {
  vendor: string;
  resumeAI: string;
  voiceAI: string;
  fullATS: string;
  humanGate: string;
  transcript: string;
  multiPortal: string;
  highlight?: boolean;
};

const COLUMNS: { key: keyof Omit<Row, "vendor" | "highlight">; label: string }[] = [
  { key: "resumeAI", label: "Resume AI" },
  { key: "voiceAI", label: "Voice AI" },
  { key: "fullATS", label: "Full ATS" },
  { key: "humanGate", label: "Human Gate" },
  { key: "transcript", label: "Transcript" },
  { key: "multiPortal", label: "Multi-Portal" },
];

const ROWS: Row[] = [
  {
    vendor: "Hyrix",
    resumeAI: "✓",
    voiceAI: "✓",
    fullATS: "Hyrix ✓",
    humanGate: "✓ Every stage",
    transcript: "✓ Full",
    multiPortal: "✓ 20+",
    highlight: true,
  },
  {
    vendor: "Paradox (Workday)",
    resumeAI: "✓",
    voiceAI: "✓",
    fullATS: "Partial",
    humanGate: "✗ autonomous",
    transcript: "—",
    multiPortal: "Partial",
  },
  {
    vendor: "TurboHire",
    resumeAI: "✓",
    voiceAI: "—",
    fullATS: "✓",
    humanGate: "Partial",
    transcript: "—",
    multiPortal: "Partial",
  },
  {
    vendor: "Mokka",
    resumeAI: "✓",
    voiceAI: "✓",
    fullATS: "—",
    humanGate: "—",
    transcript: "—",
    multiPortal: "—",
  },
  {
    vendor: "Naukri Talent Cloud",
    resumeAI: "Limited",
    voiceAI: "—",
    fullATS: "Limited",
    humanGate: "—",
    transcript: "—",
    multiPortal: "Single",
  },
  {
    vendor: "Eightfold AI",
    resumeAI: "✓",
    voiceAI: "✓",
    fullATS: "Partial",
    humanGate: "✗ autonomous",
    transcript: "Partial",
    multiPortal: "Partial",
  },
  {
    vendor: "HireVue",
    resumeAI: "—",
    voiceAI: "—",
    fullATS: "sits on ATS",
    humanGate: "—",
    transcript: "Partial",
    multiPortal: "—",
  },
];

function Cell({ value, highlight }: { value: string; highlight?: boolean }) {
  const isCheck = value.startsWith("✓");
  const isCross = value.startsWith("✗");
  return (
    <span
      className={
        isCheck
          ? highlight
            ? "font-semibold text-orange-dark"
            : "font-medium text-navy-800"
          : isCross
          ? "text-navy-400"
          : "text-navy-500"
      }
    >
      {value}
    </span>
  );
}

export function ComparisonTable() {
  return (
    <div className="overflow-x-auto rounded-card border border-surface-border shadow-soft">
      <table className="w-full min-w-[820px] border-collapse text-left text-sm">
        <thead>
          <tr className="bg-surface-muted">
            <th className="whitespace-nowrap px-5 py-4 font-semibold text-navy-800">Vendor</th>
            {COLUMNS.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-5 py-4 font-semibold text-navy-800">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr
              key={row.vendor}
              className={`border-t border-surface-border ${
                row.highlight ? "bg-orange/[0.07]" : "bg-white"
              }`}
            >
              <td
                className={`whitespace-nowrap px-5 py-4 font-semibold ${
                  row.highlight ? "text-orange-dark" : "text-navy-900"
                }`}
              >
                {row.vendor}
              </td>
              {COLUMNS.map((c) => (
                <td key={c.key} className="whitespace-nowrap px-5 py-4">
                  <Cell value={row[c.key]} highlight={row.highlight} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

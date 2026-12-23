import { PageHeader } from "@/components/ui/page-header";

const settings = [
  { label: "Ollama model", value: "llama3.2:3b" },
  { label: "Embedding model", value: "Xenova/all-MiniLM-L6-v2" },
  { label: "Vector dimensions", value: "384" },
  { label: "Chunk size", value: "1000" },
  { label: "Chunk overlap", value: "200" },
  { label: "Top-K retrieval", value: "5" },
];

export default function SettingsPage() {
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Runtime configuration is loaded from local environment variables."
      />
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <tbody>
            {settings.map((item) => (
              <tr key={item.label} className="border-b border-border last:border-0">
                <th className="px-4 py-3 font-medium">{item.label}</th>
                <td className="px-4 py-3 text-muted">{item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

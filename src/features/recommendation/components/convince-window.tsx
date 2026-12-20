import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { convinceMe } from "~/features/recommendation/server/convince";
import { Button } from "~/components/ui/button";
import { Loader2, FileText, Copy } from "lucide-react";

interface ConvinceWindowProps {
  id: string;
  sessionId: string;
}

export function ConvinceWindow({ id: _id, sessionId }: ConvinceWindowProps) {
  const { data, isPending, error } = useQuery({
    queryKey: ["convince-pitch", sessionId],
    queryFn: () => convinceMe({ data: { sessionId } }),
    staleTime: Infinity,
  });

  async function handleCopy() {
    if (!data?.pitch) return;
    try {
      await navigator.clipboard.writeText(data.pitch);
      toast.success("Pitch copied!");
    } catch {
      toast.error("Could not copy pitch.");
    }
  }

  return (
    <div className="flex flex-col h-full bg-white text-vapor-dark font-mono text-xs select-none">
      <div className="flex items-center justify-between gap-2 px-3 py-1 bg-vapor-cream border-b border-vapor-dark text-xxs font-sans">
        <span className="font-pixel text-micro text-vapor-rose-dark">PITCH.TXT</span>
        <Button
          type="button"
          variant="vapor"
          disabled={!data?.pitch}
          onClick={handleCopy}
          className="h-5 px-2 text-micro font-pixel flex items-center gap-1"
        >
          <Copy size={10} />
          COPY
        </Button>
      </div>

      <div className="flex-1 p-4 overflow-auto select-text leading-relaxed">
        {isPending && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-vapor-rose-dark select-none">
            <Loader2 className="animate-spin" size={24} />
            <span className="font-pixel text-micro uppercase tracking-wider">
              Running persuasion subroutines...
            </span>
          </div>
        )}

        {error && (
          <div className="p-3 border-2 border-dashed border-red-500 bg-red-50 text-red-700 font-sans text-xs">
            <p className="font-bold mb-1">Execution Error</p>
            <p>{error.message || "Failed to load persuasion logs."}</p>
          </div>
        )}

        {data?.pitch && (
          <div className="flex gap-3 items-start select-all whitespace-pre-wrap">
            <FileText size={16} className="text-vapor-rose-dark shrink-0 mt-0.5" />
            <p className="italic">"{data.pitch}"</p>
          </div>
        )}
      </div>

      <div className="px-3 py-0.5 bg-vapor-cream border-t border-vapor-dark flex items-center justify-between text-xxs font-sans text-vapor-dark opacity-85 select-none">
        <span>Ln 1, Col 1</span>
        <span>Windows (CRLF)</span>
      </div>
    </div>
  );
}

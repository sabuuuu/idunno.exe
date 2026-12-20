import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import { Button } from "~/components/ui/button";
import { fetchPosterDataUrlServerFn } from "~/server/poster-proxy";
import { toPng, toBlob } from "html-to-image";
import toast from "react-hot-toast";
import { Save, Copy, Link2, Share2 } from "lucide-react";

interface ShareDialogProps {
  id: string;
  sessionId?: string;
  targetWindowId?: string;
  title: string;
  year: string;
  type: "movie" | "tv" | "anime";
  poster?: string;
  rationale?: string;
  imdbId?: string;
  malId?: number;
}

const TYPE_LABEL: Record<ShareDialogProps["type"], string> = {
  movie: "MOVIE",
  tv: "TV SERIES",
  anime: "ANIME",
};

export function ShareDialog({
  id,
  sessionId,
  title,
  year,
  type,
  poster,
  rationale,
}: ShareDialogProps) {
  const { closeWindow } = useWindowManager();
  const exportCardRef = React.useRef<HTMLDivElement>(null);

  const { data: posterDataUrl } = useQuery({
    queryKey: ["poster-data-url", poster],
    queryFn: () => fetchPosterDataUrlServerFn({ data: poster! }),
    enabled: Boolean(poster && poster !== "N/A"),
    staleTime: Infinity,
  });

  const shareUrl =
    sessionId && typeof window !== "undefined"
      ? `${window.location.origin}/result/${sessionId}`
      : null;
  const canNativeShare =
    Boolean(shareUrl) && typeof navigator !== "undefined" && typeof navigator.share === "function";

  const captureOptions = {
    cacheBust: false,
    pixelRatio: 2,
  };

  const handleDownload = async () => {
    const node = exportCardRef.current;
    if (!node) {
      toast.error("Could not prepare share card.");
      return;
    }

    try {
      const dataUrl = await toPng(node, captureOptions);
      const link = document.createElement("a");
      const filename = `idonnu-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-card.png`;
      link.download = filename;
      link.href = dataUrl;
      link.click();
      toast.success("Share card saved!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate image download.");
    }
  };

  const handleCopy = async () => {
    const node = exportCardRef.current;
    if (!node) {
      toast.error("Could not prepare share card.");
      return;
    }

    try {
      const blob = await toBlob(node, captureOptions);
      if (blob) {
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob }),
        ]);
        toast.success("Share card copied to clipboard!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not copy image to clipboard. Try downloading instead.");
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied!");
    } catch {
      toast.error("Could not copy link.");
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: `${title} — Idonnu`,
        text: `Check out this recommendation: ${title}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet.
    }
  };

  return (
    <div className="flex flex-col items-center justify-between p-4 h-full bg-vapor-cream text-vapor-dark font-sans select-none overflow-auto">
      <div className="w-full flex-1 flex items-center justify-center">
        <div
          ref={exportCardRef}
          className="w-full max-w-[360px] border-2 border-vapor-dark bg-vapor-cream shadow-win98-out overflow-hidden"
        >
          <div className="flex items-center justify-between px-2 py-1 bg-linear-to-r from-vapor-rose-dark to-vapor-rose text-white">
            <span className="font-pixel text-micro tracking-wider">MATCH.DAT</span>
            <span className="font-pixel text-micro">IDONNU</span>
          </div>
          <div className="flex gap-3 p-3 items-start">
            {posterDataUrl && (
              <img
                src={posterDataUrl}
                alt={`${title} poster`}
                className="w-24 shrink-0 border-2 border-vapor-rose bg-white p-0.5 object-cover aspect-2/3"
              />
            )}
            <div className="flex flex-col gap-1.5 min-w-0 flex-1">
              <div className="font-retro text-2xl leading-none uppercase text-vapor-rose-dark wrap-break-word">
                {title}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inventory-tag px-1.5 py-0.5 font-retro text-sm text-vapor-rose-dark">
                  {TYPE_LABEL[type]}
                </span>
                {year && year !== "N/A" && (
                  <span className="font-mono text-xxs font-bold text-vapor-rose-dark">
                    {year}
                  </span>
                )}
              </div>
              {rationale && (
                <p className="font-retro text-base leading-tight text-vapor-dark opacity-90">
                  "{rationale}"
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="w-full flex flex-col gap-2 mt-4 pt-3 border-t border-dashed border-vapor-rose/30">
        {shareUrl && (
          <div className="flex justify-center gap-2 w-full">
            <Button
              variant="vapor"
              onClick={handleCopyLink}
              className="flex-1 font-pixel text-micro tracking-wide uppercase h-10 px-3 bg-vapor-muted border border-vapor-dark shadow-win98-out flex items-center justify-center gap-1.5"
            >
              <Link2 size={12} className="shrink-0" />
              COPY LINK
            </Button>
            {canNativeShare && (
              <Button
                variant="vapor"
                onClick={handleNativeShare}
                className="flex-1 font-pixel text-micro tracking-wide uppercase h-10 px-3 bg-vapor-rose text-vapor-cream border border-vapor-dark shadow-win98-out flex items-center justify-center gap-1.5"
              >
                <Share2 size={12} className="shrink-0" />
                SHARE
              </Button>
            )}
          </div>
        )}
        <div className="flex justify-center gap-2 w-full">
          <Button
            variant="vapor"
            onClick={handleDownload}
            className="flex-1 font-pixel text-micro tracking-wide uppercase h-10 px-3 bg-vapor-muted border border-vapor-dark shadow-win98-out flex items-center justify-center gap-1.5"
          >
            <Save size={12} className="shrink-0" />
            DOWNLOAD PNG
          </Button>
          <Button
            variant="vapor"
            onClick={handleCopy}
            className="flex-1 font-pixel text-micro tracking-wide uppercase h-10 px-3 bg-vapor-muted border border-vapor-dark shadow-win98-out flex items-center justify-center gap-1.5"
          >
            <Copy size={12} className="shrink-0" />
            COPY IMAGE
          </Button>
        </div>
        <Button
          variant="vapor"
          onClick={() => closeWindow(id)}
          className="w-full font-pixel text-micro tracking-wide uppercase h-8 bg-vapor-cream border border-vapor-dark shadow-win98-out"
        >
          CLOSE
        </Button>
      </div>
    </div>
  );
}

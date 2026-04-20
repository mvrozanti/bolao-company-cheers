import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface WorldCupCardProps {
  name: string;
  companyName: string;
  avatarUrl?: string | null;
}

type Format = "square" | "horizontal";

const FORMATS: Record<Format, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: "Quadrado (LinkedIn Post)" },
  horizontal: { w: 1200, h: 627, label: "Horizontal (LinkedIn Banner)" },
};

// Load image as HTMLImageElement (with CORS)
const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const drawCard = async (
  canvas: HTMLCanvasElement,
  format: Format,
  data: { name: string; companyName: string; avatarUrl?: string | null }
) => {
  const { w, h } = FORMATS[format];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // === BACKGROUND: Deep stadium night gradient ===
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0a1628");
  bg.addColorStop(0.5, "#0f2942");
  bg.addColorStop(1, "#06101e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // === Stadium light glow (top) ===
  const glow1 = ctx.createRadialGradient(w * 0.25, 0, 0, w * 0.25, 0, h * 0.6);
  glow1.addColorStop(0, "rgba(229, 161, 0, 0.25)");
  glow1.addColorStop(1, "rgba(229, 161, 0, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.85, h * 0.1, 0, w * 0.85, h * 0.1, h * 0.7);
  glow2.addColorStop(0, "rgba(27, 122, 74, 0.35)");
  glow2.addColorStop(1, "rgba(27, 122, 74, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  // === Subtle grid (field lines) ===
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  const gridSize = 60;
  for (let x = 0; x < w; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // === Gold border frame ===
  const borderPad = Math.round(w * 0.025);
  const borderGrad = ctx.createLinearGradient(0, 0, w, h);
  borderGrad.addColorStop(0, "#E5A100");
  borderGrad.addColorStop(0.5, "#FFD56B");
  borderGrad.addColorStop(1, "#A66F00");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.strokeRect(borderPad, borderPad, w - borderPad * 2, h - borderPad * 2);

  // Inner thin line
  ctx.strokeStyle = "rgba(229, 161, 0, 0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(borderPad + 12, borderPad + 12, w - (borderPad + 12) * 2, h - (borderPad + 12) * 2);

  // === Top label: COPA DO MUNDO 2026 ===
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const isSquare = format === "square";
  const topY = isSquare ? h * 0.13 : h * 0.18;

  // Small star/decoration
  ctx.fillStyle = "#E5A100";
  ctx.font = `${Math.round(w * 0.018)}px sans-serif`;
  ctx.fillText("★ ★ ★", w / 2, topY - Math.round(w * 0.035));

  ctx.fillStyle = "#E5A100";
  ctx.font = `900 ${Math.round(w * 0.038)}px Inter, system-ui, sans-serif`;
  ctx.letterSpacing = "8px";
  ctx.fillText("COPA DO MUNDO 2026", w / 2, topY);

  // Decorative line under
  const lineW = w * 0.15;
  ctx.strokeStyle = "rgba(229, 161, 0, 0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - lineW, topY + Math.round(w * 0.028));
  ctx.lineTo(w / 2 + lineW, topY + Math.round(w * 0.028));
  ctx.stroke();

  // === Avatar ===
  const avatarSize = isSquare ? Math.round(w * 0.28) : Math.round(h * 0.42);
  const avatarX = isSquare ? w / 2 : w * 0.22;
  const avatarY = isSquare ? h * 0.42 : h * 0.55;

  // Gold ring around avatar
  ctx.save();
  const ringGrad = ctx.createLinearGradient(
    avatarX - avatarSize / 2,
    avatarY - avatarSize / 2,
    avatarX + avatarSize / 2,
    avatarY + avatarSize / 2
  );
  ringGrad.addColorStop(0, "#FFD56B");
  ringGrad.addColorStop(0.5, "#E5A100");
  ringGrad.addColorStop(1, "#A66F00");
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarSize / 2 + 8, 0, Math.PI * 2);
  ctx.stroke();

  // Outer soft glow
  ctx.shadowColor = "rgba(229, 161, 0, 0.5)";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarSize / 2 + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Clip avatar circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
  ctx.clip();

  if (data.avatarUrl) {
    try {
      const img = await loadImage(data.avatarUrl);
      // Cover-fit
      const scale = Math.max(avatarSize / img.width, avatarSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, avatarX - dw / 2, avatarY - dh / 2, dw, dh);
    } catch {
      // fallback to initials
      ctx.fillStyle = "#1B7A4A";
      ctx.fillRect(avatarX - avatarSize / 2, avatarY - avatarSize / 2, avatarSize, avatarSize);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 ${Math.round(avatarSize * 0.4)}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(getInitials(data.name), avatarX, avatarY);
    }
  } else {
    ctx.fillStyle = "#1B7A4A";
    ctx.fillRect(avatarX - avatarSize / 2, avatarY - avatarSize / 2, avatarSize, avatarSize);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `900 ${Math.round(avatarSize * 0.4)}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(data.name), avatarX, avatarY);
  }
  ctx.restore();

  // === Text block ===
  const textCenterX = isSquare ? w / 2 : w * 0.62;
  const textAlign: CanvasTextAlign = isSquare ? "center" : "left";
  const textStartX = isSquare ? w / 2 : w * 0.45;
  ctx.textAlign = textAlign;

  // "Participando da Liga"
  const participY = isSquare ? avatarY + avatarSize / 2 + Math.round(w * 0.07) : h * 0.32;
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.font = `500 ${Math.round(w * 0.022)}px Inter, sans-serif`;
  ctx.fillText("PARTICIPANDO DA LIGA", textStartX, participY);

  // Participant name
  const nameY = participY + Math.round(w * 0.045);
  ctx.fillStyle = "#FFFFFF";
  const nameSize = isSquare ? Math.round(w * 0.055) : Math.round(w * 0.045);
  ctx.font = `900 ${nameSize}px Inter, system-ui, sans-serif`;

  // Truncate name if too wide
  let displayName = data.name.toUpperCase();
  const maxWidth = isSquare ? w * 0.85 : w * 0.5;
  while (ctx.measureText(displayName).width > maxWidth && displayName.length > 3) {
    displayName = displayName.slice(0, -2);
  }
  if (displayName !== data.name.toUpperCase()) displayName += "…";
  ctx.fillText(displayName, textStartX, nameY);

  // Decorative gold underline below name
  const underlineY = nameY + Math.round(w * 0.035);
  const underlineW = isSquare ? w * 0.08 : w * 0.06;
  ctx.strokeStyle = "#E5A100";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (isSquare) {
    ctx.moveTo(w / 2 - underlineW, underlineY);
    ctx.lineTo(w / 2 + underlineW, underlineY);
  } else {
    ctx.moveTo(textStartX, underlineY);
    ctx.lineTo(textStartX + underlineW * 2, underlineY);
  }
  ctx.stroke();

  // Company badge
  const companyY = underlineY + Math.round(w * 0.045);
  ctx.fillStyle = "rgba(229, 161, 0, 0.95)";
  ctx.font = `700 ${Math.round(w * 0.02)}px Inter, sans-serif`;
  const ligaLabel = "LIGA: ";
  ctx.fillText(ligaLabel + data.companyName.toUpperCase(), textStartX, companyY);

  // === Bottom: brand ===
  const brandY = h - borderPad - Math.round(w * 0.04);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.font = `500 ${Math.round(w * 0.018)}px Inter, sans-serif`;
  ctx.fillText("palpitando.com.br", w / 2, brandY);

  // Tiny dot separator
  ctx.fillStyle = "rgba(229, 161, 0, 0.6)";
  ctx.beginPath();
  ctx.arc(w / 2 - 90, brandY, 2, 0, Math.PI * 2);
  ctx.arc(w / 2 + 90, brandY, 2, 0, Math.PI * 2);
  ctx.fill();
};

const WorldCupCard = ({ name, companyName, avatarUrl }: WorldCupCardProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<Format>("square");
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generate = useCallback(async () => {
    if (!canvasRef.current) return;
    setGenerating(true);
    try {
      await drawCard(canvasRef.current, format, { name, companyName, avatarUrl });
      setGenerated(true);
    } catch (err) {
      console.error("[WorldCupCard] erro ao gerar:", err);
      toast.error("Erro ao gerar o card. Tente novamente.");
    } finally {
      setGenerating(false);
    }
  }, [format, name, companyName, avatarUrl]);

  // Auto-generate preview on mount + when format changes
  useEffect(() => {
    generate();
  }, [generate]);

  const handleDownload = () => {
    if (!canvasRef.current || !generated) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.download = `card-copa-2026-${safeName}-${format}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Card baixado!");
    }, "image/png");
  };

  if (!name || !companyName) {
    return (
      <p className="text-sm text-muted-foreground">
        Para gerar seu card, é necessário ter nome e empresa cadastrados.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={format} onValueChange={(v) => setFormat(v as Format)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="square">Quadrado 1080×1080</TabsTrigger>
          <TabsTrigger value="horizontal">Horizontal 1200×627</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="rounded-lg border bg-muted/30 p-3 sm:p-4 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          className="max-w-full h-auto rounded-md shadow-lg"
          style={{
            aspectRatio: format === "square" ? "1 / 1" : "1200 / 627",
            maxHeight: 480,
          }}
          aria-label="Pré-visualização do card da Copa do Mundo 2026"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} variant="outline" disabled={generating}>
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Gerando...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Gerar card
            </>
          )}
        </Button>
        <Button onClick={handleDownload} disabled={!generated || generating}>
          <Download className="h-4 w-4" /> Baixar imagem
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Compartilhe no LinkedIn para mostrar que você está na disputa! O card é gerado
        localmente no seu navegador com seus dados reais.
      </p>
    </div>
  );
};

export default WorldCupCard;

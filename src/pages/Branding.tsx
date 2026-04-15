import { Palette, Save, Upload, Image, X, Eye } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const getPublicUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/company-assets/${path}`;

const Branding = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const [companyForm, setCompanyForm] = useState({
    name: "",
    primary_color: "#1B7A4A",
    secondary_color: "#E5A100",
  });
  const [brandingForm, setBrandingForm] = useState({ welcome_message: "" });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState<"logo" | "banner" | null>(null);

  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  const { data: company } = useQuery({
    queryKey: ["company", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data } = await supabase.from("companies").select("*").eq("id", profile.companyId).maybeSingle();
      return data;
    },
    enabled: !!profile.companyId,
  });

  const { data: branding } = useQuery({
    queryKey: ["branding", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data } = await supabase.from("company_branding").select("*").eq("company_id", profile.companyId).maybeSingle();
      return data;
    },
    enabled: !!profile.companyId,
  });

  useEffect(() => {
    if (company) {
      setCompanyForm({
        name: company.name,
        primary_color: company.primary_color || "#1B7A4A",
        secondary_color: company.secondary_color || "#E5A100",
      });
      if (company.logo_url) setLogoPreview(company.logo_url);
    }
    if (branding) {
      setBrandingForm({ welcome_message: branding.welcome_message || "" });
      if (branding.banner_url) setBannerPreview(branding.banner_url);
    }
  }, [company, branding]);

  const uploadFile = async (file: File, type: "logo" | "banner") => {
    if (!profile.companyId) return null;
    setUploading(type);
    try {
      const ext = file.name.split(".").pop();
      const path = `${profile.companyId}/${type}.${ext}`;

      const { error } = await supabase.storage
        .from("company-assets")
        .upload(path, file, { upsert: true });
      if (error) throw error;

      const url = `${getPublicUrl(path)}?t=${Date.now()}`;

      if (type === "logo") {
        await supabase.from("companies").update({ logo_url: url }).eq("id", profile.companyId);
        setLogoPreview(url);
      } else {
        if (branding) {
          await supabase.from("company_branding").update({ banner_url: url }).eq("id", branding.id);
        } else {
          await supabase.from("company_branding").insert({ company_id: profile.companyId, banner_url: url });
        }
        setBannerPreview(url);
      }

      queryClient.invalidateQueries({ queryKey: ["company"] });
      queryClient.invalidateQueries({ queryKey: ["branding"] });
      queryClient.invalidateQueries({ queryKey: ["company-branding-ctx"] });
      queryClient.invalidateQueries({ queryKey: ["company-branding-extra"] });
      toast.success(`${type === "logo" ? "Logo" : "Banner"} atualizado!`);
    } catch (err: any) {
      toast.error(err.message || "Erro no upload");
    } finally {
      setUploading(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: "logo" | "banner") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Máximo 5MB.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Apenas imagens são permitidas.");
      return;
    }
    uploadFile(file, type);
  };

  const removeLogo = async () => {
    if (!profile.companyId) return;
    await supabase.from("companies").update({ logo_url: null }).eq("id", profile.companyId);
    setLogoPreview(null);
    queryClient.invalidateQueries({ queryKey: ["company"] });
    queryClient.invalidateQueries({ queryKey: ["company-branding-ctx"] });
    toast.success("Logo removido");
  };

  const removeBanner = async () => {
    if (!branding) return;
    await supabase.from("company_branding").update({ banner_url: null }).eq("id", branding.id);
    setBannerPreview(null);
    queryClient.invalidateQueries({ queryKey: ["branding"] });
    queryClient.invalidateQueries({ queryKey: ["company-branding-extra"] });
    toast.success("Banner removido");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (company) {
        const { error } = await supabase.from("companies").update({
          name: companyForm.name,
          primary_color: companyForm.primary_color,
          secondary_color: companyForm.secondary_color,
        }).eq("id", company.id);
        if (error) throw error;
      }
      if (branding) {
        const { error } = await supabase.from("company_branding").update({
          welcome_message: brandingForm.welcome_message,
        }).eq("id", branding.id);
        if (error) throw error;
      } else if (profile.companyId) {
        const { error } = await supabase.from("company_branding").insert({
          company_id: profile.companyId,
          welcome_message: brandingForm.welcome_message,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company"] });
      queryClient.invalidateQueries({ queryKey: ["branding"] });
      queryClient.invalidateQueries({ queryKey: ["company-branding-ctx"] });
      queryClient.invalidateQueries({ queryKey: ["company-branding-extra"] });
      toast.success("Personalização salva!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="animate-fade-in">
      <PageHeader title="Personalização" description="Configure a identidade visual do bolão da sua empresa" />

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Identity */}
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading">Identidade Visual</CardTitle>
              <CardDescription>Nome, cores e logo da empresa</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Nome do bolão</Label>
                <Input
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm((f) => ({ ...f, name: e.target.value }))}
                  maxLength={100}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cor principal</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      type="color"
                      className="w-12 h-10 p-1 cursor-pointer"
                      value={companyForm.primary_color}
                      onChange={(e) => setCompanyForm((f) => ({ ...f, primary_color: e.target.value }))}
                    />
                    <Input
                      value={companyForm.primary_color}
                      onChange={(e) => setCompanyForm((f) => ({ ...f, primary_color: e.target.value }))}
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Cor secundária</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      type="color"
                      className="w-12 h-10 p-1 cursor-pointer"
                      value={companyForm.secondary_color}
                      onChange={(e) => setCompanyForm((f) => ({ ...f, secondary_color: e.target.value }))}
                    />
                    <Input
                      value={companyForm.secondary_color}
                      onChange={(e) => setCompanyForm((f) => ({ ...f, secondary_color: e.target.value }))}
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Logo upload */}
              <div className="space-y-2">
                <Label>Logo da empresa</Label>
                <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, "logo")} />
                {logoPreview ? (
                  <div className="relative inline-block">
                    <img src={logoPreview} alt="Logo" className="h-20 w-20 object-contain rounded-xl border bg-background p-2" />
                    <button
                      onClick={removeLogo}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:opacity-80"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => logoRef.current?.click()}
                    disabled={uploading === "logo"}
                    className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary transition-colors w-full"
                  >
                    <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {uploading === "logo" ? "Enviando..." : "Clique para enviar o logo (max 5MB)"}
                    </p>
                  </button>
                )}
                {logoPreview && (
                  <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()} disabled={uploading === "logo"}>
                    <Upload className="h-3 w-3 mr-1" /> Trocar logo
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Content */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading">Conteúdo</CardTitle>
              <CardDescription>Mensagem e banner do bolão</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Mensagem de boas-vindas</Label>
                <Textarea
                  value={brandingForm.welcome_message}
                  onChange={(e) => setBrandingForm((f) => ({ ...f, welcome_message: e.target.value }))}
                  rows={3}
                  placeholder="Ex: Bem-vindo ao bolão da Copa 2026!"
                  maxLength={500}
                />
              </div>

              {/* Banner upload */}
              <div className="space-y-2">
                <Label>Banner / Capa</Label>
                <p className="text-xs text-muted-foreground">Dimensões recomendadas: 1920x400px (proporção 4.8:1)</p>
                <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, "banner")} />
                {bannerPreview ? (
                  <div className="relative">
                    <img src={bannerPreview} alt="Banner" className="w-full h-32 object-cover rounded-xl border" />
                    <button
                      onClick={removeBanner}
                      className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:opacity-80"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => bannerRef.current?.click()}
                    disabled={uploading === "banner"}
                    className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors w-full"
                  >
                    <Image className="h-6 w-6 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {uploading === "banner" ? "Enviando..." : "Clique para enviar um banner (max 5MB)"}
                    </p>
                  </button>
                )}
                {bannerPreview && (
                  <Button variant="outline" size="sm" onClick={() => bannerRef.current?.click()} disabled={uploading === "banner"}>
                    <Upload className="h-3 w-3 mr-1" /> Trocar banner
                  </Button>
                )}
              </div>

              <Button
                onClick={() => saveMutation.mutate()}
                className="gradient-hero text-primary-foreground border-0 w-full"
                disabled={saveMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                {saveMutation.isPending ? "Salvando..." : "Salvar personalização"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Live Preview */}
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <Eye className="h-5 w-5" /> Preview
              </CardTitle>
              <CardDescription>Visualize como ficará a identidade visual</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Banner preview */}
              <div
                className="rounded-xl overflow-hidden mb-4"
                style={{
                  background: bannerPreview
                    ? undefined
                    : `linear-gradient(135deg, ${companyForm.primary_color}, ${companyForm.secondary_color})`,
                  height: "120px",
                }}
              >
                {bannerPreview ? (
                  <img src={bannerPreview} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <span className="text-white/70 text-sm">Área do banner</span>
                  </div>
                )}
              </div>

              {/* Logo + name */}
              <div className="flex items-center gap-4 mb-4">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo" className="h-14 w-14 object-contain rounded-xl border bg-background p-1" />
                ) : (
                  <div
                    className="h-14 w-14 rounded-xl flex items-center justify-center text-white font-heading font-bold text-xl"
                    style={{ backgroundColor: companyForm.primary_color }}
                  >
                    {companyForm.name?.charAt(0) || "B"}
                  </div>
                )}
                <div>
                  <h3 className="font-heading font-bold text-lg">{companyForm.name || "Nome do bolão"}</h3>
                  <p className="text-sm text-muted-foreground">Corporativo</p>
                </div>
              </div>

              {/* Welcome message */}
              {brandingForm.welcome_message && (
                <div className="rounded-lg p-4" style={{ backgroundColor: `${companyForm.primary_color}10` }}>
                  <p className="text-sm">{brandingForm.welcome_message}</p>
                </div>
              )}

              {/* Color swatches */}
              <div className="flex gap-3 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg border" style={{ backgroundColor: companyForm.primary_color }} />
                  <span className="text-xs text-muted-foreground">Principal</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg border" style={{ backgroundColor: companyForm.secondary_color }} />
                  <span className="text-xs text-muted-foreground">Secundária</span>
                </div>
              </div>

              {/* Simulated sidebar colors */}
              <div className="mt-4 rounded-xl overflow-hidden">
                <div
                  className="p-4 text-white"
                  style={{ background: `linear-gradient(135deg, ${companyForm.primary_color}, ${adjustColor(companyForm.primary_color, -30)})` }}
                >
                  <p className="font-heading font-bold text-sm mb-2">Menu lateral</p>
                  <div className="space-y-1">
                    <div className="rounded-lg px-3 py-1.5 text-xs bg-white/15">Dashboard</div>
                    <div className="rounded-lg px-3 py-1.5 text-xs text-white/70">Palpites</div>
                    <div className="rounded-lg px-3 py-1.5 text-xs text-white/70">Ranking</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

/** Darken a hex color by a given amount */
function adjustColor(hex: string, amount: number): string {
  try {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  } catch {
    return hex;
  }
}

export default Branding;

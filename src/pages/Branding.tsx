import { Palette, Save, Upload } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const Branding = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [companyForm, setCompanyForm] = useState({ name: "", primary_color: "#1B7A4A", secondary_color: "#E5A100" });
  const [brandingForm, setBrandingForm] = useState({ welcome_message: "" });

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
    if (company) setCompanyForm({ name: company.name, primary_color: company.primary_color || "#1B7A4A", secondary_color: company.secondary_color || "#E5A100" });
    if (branding) setBrandingForm({ welcome_message: branding.welcome_message || "" });
  }, [company, branding]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (company) {
        await supabase.from("companies").update({ name: companyForm.name, primary_color: companyForm.primary_color, secondary_color: companyForm.secondary_color }).eq("id", company.id);
      }
      if (branding) {
        await supabase.from("company_branding").update({ welcome_message: brandingForm.welcome_message }).eq("id", branding.id);
      } else if (profile.companyId) {
        await supabase.from("company_branding").insert({ company_id: profile.companyId, welcome_message: brandingForm.welcome_message });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company"] });
      queryClient.invalidateQueries({ queryKey: ["branding"] });
      toast({ title: "Personalização salva!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="animate-fade-in">
      <PageHeader title="Personalização" description="Configure a identidade visual do bolão" />
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader><CardTitle className="font-heading">Identidade Visual</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do bolão</Label>
              <Input value={companyForm.name} onChange={(e) => setCompanyForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Cor principal</Label>
              <div className="flex gap-3 items-center">
                <Input type="color" className="w-12 h-10 p-1 cursor-pointer" value={companyForm.primary_color} onChange={(e) => setCompanyForm(f => ({ ...f, primary_color: e.target.value }))} />
                <Input value={companyForm.primary_color} onChange={(e) => setCompanyForm(f => ({ ...f, primary_color: e.target.value }))} className="flex-1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cor secundária</Label>
              <div className="flex gap-3 items-center">
                <Input type="color" className="w-12 h-10 p-1 cursor-pointer" value={companyForm.secondary_color} onChange={(e) => setCompanyForm(f => ({ ...f, secondary_color: e.target.value }))} />
                <Input value={companyForm.secondary_color} onChange={(e) => setCompanyForm(f => ({ ...f, secondary_color: e.target.value }))} className="flex-1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Logo da empresa</Label>
              <div className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Funcionalidade de upload será habilitada em breve</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardHeader><CardTitle className="font-heading">Conteúdo</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Mensagem de boas-vindas</Label>
              <Textarea value={brandingForm.welcome_message} onChange={(e) => setBrandingForm(f => ({ ...f, welcome_message: e.target.value }))} rows={4} placeholder="Ex: Bem-vindo ao bolão da Copa 2026!" />
            </div>
            <Button onClick={() => saveMutation.mutate()} className="gradient-hero text-primary-foreground border-0 w-full" disabled={saveMutation.isPending}>
              <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Salvando..." : "Salvar personalização"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Branding;

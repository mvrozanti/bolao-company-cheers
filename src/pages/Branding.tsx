import { Palette, Save, Upload } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const Branding = () => {
  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Personalização"
        description="Configure a identidade visual do bolão da sua empresa"
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-heading">Identidade Visual</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do bolão</Label>
              <Input placeholder="Ex: Bolão Copa 2026 - Empresa XYZ" />
            </div>
            <div className="space-y-2">
              <Label>Cor principal</Label>
              <div className="flex gap-3 items-center">
                <Input type="color" className="w-12 h-10 p-1 cursor-pointer" />
                <Input placeholder="#1B7A4A" className="flex-1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cor secundária</Label>
              <div className="flex gap-3 items-center">
                <Input type="color" className="w-12 h-10 p-1 cursor-pointer" />
                <Input placeholder="#E5A100" className="flex-1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Logo da empresa</Label>
              <div className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Clique para enviar ou arraste a logo aqui</p>
                <p className="text-xs text-muted-foreground mt-1">PNG, JPG ou SVG até 2MB</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-heading">Conteúdo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Mensagem de boas-vindas</Label>
              <Textarea placeholder="Ex: Bem-vindo ao bolão da Copa 2026! Faça seus palpites e concorra a prêmios." rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Banner/Capa (opcional)</Label>
              <div className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary transition-colors">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Envie uma imagem de capa</p>
                <p className="text-xs text-muted-foreground mt-1">Recomendado: 1200x400px</p>
              </div>
            </div>
            <Button className="gradient-hero text-primary-foreground border-0 w-full">
              <Save className="h-4 w-4 mr-2" /> Salvar personalização
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Branding;

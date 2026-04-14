import { Settings } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";

const CompanySettings = () => (
  <div className="animate-fade-in">
    <PageHeader title="Configurações" description="Configurações gerais da empresa no sistema" />

    <Card className="shadow-card max-w-2xl">
      <CardHeader>
        <CardTitle className="font-heading">Dados da Empresa</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Nome da empresa</Label>
          <Input placeholder="Nome da empresa" />
        </div>
        <div className="space-y-2">
          <Label>Slug (URL)</Label>
          <Input placeholder="minha-empresa" />
        </div>
        <div className="space-y-2">
          <Label>E-mail de contato</Label>
          <Input type="email" placeholder="contato@empresa.com" />
        </div>
        <Button className="gradient-hero text-primary-foreground border-0">
          <Save className="h-4 w-4 mr-2" /> Salvar configurações
        </Button>
      </CardContent>
    </Card>
  </div>
);

export default CompanySettings;

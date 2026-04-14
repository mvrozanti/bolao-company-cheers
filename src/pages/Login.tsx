import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const Login = () => (
  <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
    <Card className="w-full max-w-md shadow-elevated">
      <CardHeader className="text-center pb-2">
        <div className="flex justify-center mb-4">
          <div className="gradient-gold rounded-xl p-3">
            <Trophy className="h-8 w-8 text-secondary-foreground" />
          </div>
        </div>
        <h1 className="text-2xl font-heading font-bold">Entrar no Bolão</h1>
        <p className="text-muted-foreground text-sm">Acesse sua conta para gerenciar palpites</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" placeholder="seu@email.com" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <Input id="password" type="password" placeholder="••••••••" />
        </div>
        <Button className="w-full gradient-hero text-primary-foreground border-0">
          Entrar
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          <Link to="/" className="text-primary hover:underline">← Voltar para o início</Link>
        </p>
      </CardContent>
    </Card>
  </div>
);

export default Login;

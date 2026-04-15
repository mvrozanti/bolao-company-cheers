import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trophy, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotMsg, setShowForgotMsg] = useState(false);
  const { signIn, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (error) {
      toast({
        title: "Erro ao entrar",
        description: error.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : error.message,
        variant: "destructive",
      });
      return;
    }
  };

  const { user, loading } = useAuth();
  
  if (user && !loading && profile.role) {
    if (profile.role === "admin_global") {
      navigate("/admin", { replace: true });
    } else {
      navigate("/dashboard", { replace: true });
    }
  }

  return (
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
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full gradient-hero text-primary-foreground border-0"
              disabled={isLoading}
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </Button>

            {showForgotMsg && (
              <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3 animate-fade-in">
                <Info className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">
                  Entre em contato com o <span className="font-medium text-foreground">RH da sua empresa</span> para solicitar uma nova senha.
                </p>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <button
                type="button"
                onClick={() => setShowForgotMsg((v) => !v)}
                className="text-primary hover:underline"
              >
                Esqueceu a senha?
              </button>
              <Link to="/" className="text-muted-foreground hover:underline">
                ← Voltar
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;

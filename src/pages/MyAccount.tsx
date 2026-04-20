import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Lock, Eye, EyeOff, User, Mail, Camera, Trophy } from "lucide-react";
import AvatarUploader from "@/components/AvatarUploader";
import WorldCupCard from "@/components/WorldCupCard";

const MIN_PASSWORD_LENGTH = 8;

const MyAccount = () => {
  const { user, profile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword.trim()) {
      toast.error("Informe a senha atual.");
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      toast.error(`A nova senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("A nova senha e a confirmação não coincidem.");
      return;
    }
    if (currentPassword === newPassword) {
      toast.error("A nova senha deve ser diferente da senha atual.");
      return;
    }

    setLoading(true);
    try {
      // Verify current password by re-authenticating
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword,
      });

      if (signInError) {
        toast.error("Senha atual incorreta.");
        setLoading(false);
        return;
      }

      // Update to new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        toast.error(updateError.message || "Erro ao atualizar a senha.");
        setLoading(false);
        return;
      }

      // Clear the initial_password from company_users so it's no longer valid/visible
      if (user?.id) {
        const { error: clearCuErr } = await supabase
          .from("company_users")
          .update({ initial_password: null })
          .eq("user_id", user.id);
        if (clearCuErr) {
          console.error("[MyAccount] Erro ao limpar initial_password (company_users):", clearCuErr);
        }

        // Also clear from participants table (RH user may also be a participant)
        const { error: clearPartErr } = await supabase
          .from("participants")
          .update({ initial_password: null })
          .eq("user_id", user.id);
        if (clearPartErr) {
          console.error("[MyAccount] Erro ao limpar initial_password (participants):", clearPartErr);
        }
      }

      toast.success("Senha alterada com sucesso! A senha anterior foi invalidada.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Erro inesperado ao alterar a senha.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Minha Conta" description="Gerencie suas informações pessoais e segurança" />

      <div className="grid gap-6 max-w-2xl">
        {/* Avatar card */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Camera className="h-5 w-5" />
              Foto de perfil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AvatarUploader />
          </CardContent>
        </Card>

        {/* World Cup Card */}
        <Card className="shadow-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Trophy className="h-5 w-5 text-sport-gold" />
              Meu Card da Copa
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WorldCupCard
              name={profile.name || ""}
              companyName={profile.companyName || ""}
              avatarUrl={profile.avatarUrl}
            />
          </CardContent>
        </Card>

        {/* User info card */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5" />
              Informações Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Nome:</span>
              <span className="font-medium">{profile.name || "—"}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">E-mail:</span>
              <span className="font-medium">{user?.email || "—"}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Perfil:</span>
              <span className="font-medium">
                {profile.role === "admin_global"
                  ? "Admin Global"
                  : profile.role === "admin_company"
                  ? "Admin Empresa"
                  : "Participante"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Change password card */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lock className="h-5 w-5" />
              Alterar Senha
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Senha atual</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Se você usou a senha inicial fornecida pelo RH, digite-a aqui.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-password">Nova senha</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar nova senha</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {newPassword && newPassword.length < MIN_PASSWORD_LENGTH && (
                <p className="text-xs text-destructive">
                  A senha deve ter pelo menos {MIN_PASSWORD_LENGTH} caracteres.
                </p>
              )}
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-xs text-destructive">
                  As senhas não coincidem.
                </p>
              )}

              <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                {loading ? "Alterando..." : "Alterar senha"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MyAccount;

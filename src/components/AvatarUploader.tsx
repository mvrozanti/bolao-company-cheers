import { useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "@/components/UserAvatar";

const MAX_SIZE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const AvatarUploader = () => {
  const { user, profile, refreshProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const updateAvatarUrl = async (newUrl: string | null) => {
    if (!user?.id) return;
    // Update both tables (whichever the user is in). Errors are non-fatal.
    const [{ error: cuErr }, { error: paErr }] = await Promise.all([
      supabase.from("company_users").update({ avatar_url: newUrl }).eq("user_id", user.id),
      supabase.from("participants").update({ avatar_url: newUrl }).eq("user_id", user.id),
    ]);
    if (cuErr) console.error("[Avatar] company_users update:", cuErr);
    if (paErr) console.error("[Avatar] participants update:", paErr);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user?.id) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG, WEBP ou GIF.");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`Imagem muito grande. Máximo ${MAX_SIZE_MB}MB.`);
      return;
    }

    setBusy(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
      const publicUrl = pub.publicUrl;

      await updateAvatarUrl(publicUrl);
      await refreshProfile();
      toast.success("Foto atualizada com sucesso!");
    } catch (err: any) {
      console.error("[Avatar] upload failed:", err);
      toast.error(err.message || "Erro ao enviar foto.");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!user?.id || !profile.avatarUrl) return;
    setBusy(true);
    try {
      // Best-effort: delete files in user's folder
      const { data: files } = await supabase.storage.from("avatars").list(user.id);
      if (files && files.length > 0) {
        await supabase.storage
          .from("avatars")
          .remove(files.map((f) => `${user.id}/${f.name}`));
      }
      await updateAvatarUrl(null);
      await refreshProfile();
      toast.success("Foto removida.");
    } catch (err: any) {
      console.error("[Avatar] remove failed:", err);
      toast.error(err.message || "Erro ao remover foto.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <UserAvatar name={profile.name} url={profile.avatarUrl} className="h-20 w-20" />
      <div className="flex flex-col gap-2">
        <input
          ref={fileRef}
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          className="hidden"
          onChange={handleFile}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="gap-2"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {profile.avatarUrl ? "Trocar foto" : "Enviar foto"}
          </Button>
          {profile.avatarUrl && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleRemove}
              disabled={busy}
              className="gap-2 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Remover
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG, WEBP ou GIF. Máximo {MAX_SIZE_MB}MB.</p>
      </div>
    </div>
  );
};

export default AvatarUploader;

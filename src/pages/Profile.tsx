import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import AppShell from '@/components/AppShell';
import TransactionDialog from '@/components/TransactionDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Camera, Eye, EyeOff, Loader2, Lock, Mail, Upload, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const Profile = () => {
  const { user, updatePassword } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username ?? '');
      setAvatarUrl(profile.avatar_url ?? '');
    }
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }

    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });

    if (uploadError) {
      toast.error(uploadError.message);
      setUploading(false);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);

    const url = `${publicUrl}?t=${Date.now()}`;
    setAvatarUrl(url);

    updateProfile.mutate(
      { avatar_url: url },
      {
        onSuccess: () => toast.success('Profile picture updated'),
        onError: (err) => toast.error(err.message),
        onSettled: () => setUploading(false),
      }
    );
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      toast.error('Display name cannot be empty');
      return;
    }
    updateProfile.mutate(
      { username: username.trim(), avatar_url: avatarUrl || undefined },
      {
        onSuccess: () => toast.success('Profile updated'),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error('Please fill all password fields');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setPasswordLoading(true);
    const { error } = await updatePassword(newPassword);
    setPasswordLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Password updated successfully');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const initials = (profile?.username ?? user?.email ?? '?').slice(0, 2).toUpperCase();

  return (
    <AppShell
      title="Profile & Security"
      subtitle="Manage your personal details and account credentials"
      onQuickAdd={() => setAddOpen(true)}
    >
      <div className="max-w-2xl space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        ) : (
          <>
            <Card className="gradient-card border-border/50 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold font-heading flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  Account Details
                </CardTitle>
                <CardDescription className="text-xs">
                  Update your display name and profile avatar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="relative group">
                      <Avatar className="w-16 h-16 border border-border">
                        <AvatarImage src={avatarUrl || undefined} alt={username || 'User avatar'} />
                        <AvatarFallback className="bg-accent text-accent-foreground font-heading text-lg">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        aria-label="Upload avatar"
                        className="absolute inset-0 rounded-full bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        {uploading ? (
                          <Loader2 className="w-5 h-5 text-primary animate-spin" />
                        ) : (
                          <Camera className="w-5 h-5 text-primary" />
                        )}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarUpload}
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        {profile?.username || user?.email?.split('@')[0] || 'Account'}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="h-8 text-xs gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? 'Uploading...' : 'Change Photo'}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email" className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                      Email Address
                    </Label>
                    <Input id="profile-email" value={user?.email ?? ''} disabled />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-username">Display Name</Label>
                    <Input
                      id="profile-username"
                      placeholder="Your display name"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={updateProfile.isPending}
                    className="gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold"
                  >
                    {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="gradient-card border-border/50 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold font-heading flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  Security & Password
                </CardTitle>
                <CardDescription className="text-xs">
                  Choose a strong password of at least 6 characters
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="new-password">New Password</Label>
                    <div className="relative">
                      <Input
                        id="new-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="pr-10"
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <Input
                      id="confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="outline"
                    disabled={passwordLoading}
                    className="border-primary/30 text-primary hover:bg-primary/10"
                  >
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Profile;

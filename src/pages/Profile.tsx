import { useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import DashboardHeader from '@/components/DashboardHeader';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { User, Lock, Camera, Mail, Upload, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const Profile = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-lg gradient-gold animate-pulse" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (profile && !initialized) {
    setUsername(profile.username ?? '');
    setAvatarUrl(profile.avatar_url ?? '');
    setInitialized(true);
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(path);

    // Add cache buster
    const url = `${publicUrl}?t=${Date.now()}`;
    setAvatarUrl(url);

    // Auto-save avatar
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: url })
      .eq('id', user.id);

    if (updateError) {
      toast.error(updateError.message);
    } else {
      toast.success('Profile picture updated!');
    }
    setUploading(false);
  };

  const handleUpdateProfile = () => {
    if (!username.trim()) {
      toast.error('Username cannot be empty');
      return;
    }
    updateProfile.mutate(
      { username: username.trim(), avatar_url: avatarUrl || null },
      {
        onSuccess: () => toast.success('Profile updated!'),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleChangePassword = async () => {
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
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Password updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const initials = (profile?.username ?? user.email ?? '?').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="container mx-auto px-4 py-6 space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold font-heading text-foreground">Profile Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your account and preferences</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48 bg-secondary/30" />
            <Skeleton className="h-48 bg-secondary/30" />
          </div>
        ) : (
          <>
            {/* Profile Info */}
            <Card className="gradient-card border-border/50 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-heading text-foreground flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Avatar with upload */}
                <div className="flex items-center gap-4">
                  <div className="relative group">
                    <Avatar className="w-16 h-16 border-2 border-primary/30">
                      <AvatarImage src={avatarUrl || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary font-heading text-lg">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="absolute inset-0 rounded-full bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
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
                  <div className="flex-1 space-y-1">
                    <p className="text-sm text-foreground font-medium">{profile?.username || 'No username'}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="text-xs text-primary hover:bg-primary/10 h-7 px-2"
                    >
                      <Upload className="w-3 h-3 mr-1" />
                      {uploading ? 'Uploading...' : 'Upload Photo'}
                    </Button>
                  </div>
                </div>

                {/* Email (read-only) */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Email
                  </Label>
                  <Input
                    value={user.email ?? ''}
                    disabled
                    className="bg-secondary/30 border-border/50 text-muted-foreground"
                  />
                </div>

                {/* Username */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Username</Label>
                  <Input
                    placeholder="Your display name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-secondary/50 border-border/50 text-foreground"
                  />
                </div>

                <Button
                  onClick={handleUpdateProfile}
                  disabled={updateProfile.isPending}
                  className="w-full gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold"
                >
                  {updateProfile.isPending ? 'Saving...' : 'Save Profile'}
                </Button>
              </CardContent>
            </Card>

            {/* Change Password */}
            <Card className="gradient-card border-border/50 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-heading text-foreground flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  Change Password
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">New Password</Label>
                  <Input
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-secondary/50 border-border/50 text-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Confirm New Password</Label>
                  <Input
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-secondary/50 border-border/50 text-foreground"
                  />
                </div>
                <Button
                  onClick={handleChangePassword}
                  variant="outline"
                  className="w-full border-primary/30 text-primary hover:bg-primary/10"
                >
                  Update Password
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
};

export default Profile;

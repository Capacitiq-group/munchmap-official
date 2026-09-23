import { useState } from "react";
import { useChangePassword } from "@/api/MyUserApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { KeyRound } from "lucide-react";

const ChangePasswordForm = () => {
  const { changePassword, isLoading } = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const mismatch = newPassword.length > 0 && newPassword !== confirmPassword;

  const handleSubmit = async () => {
    if (mismatch || newPassword.length < 6) return;
    await changePassword({ currentPassword, newPassword });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5" />
          Change password
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 max-w-sm">
        <div className="space-y-1">
          <Label>Current password</Label>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>New password</Label>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Confirm new password</Label>
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {mismatch && <p className="text-xs text-munchmap-tomato">Passwords don't match</p>}
        </div>
        <Button
          onClick={handleSubmit}
          disabled={
            isLoading || !currentPassword || newPassword.length < 6 || mismatch
          }
          className="bg-munchmap-carrot"
        >
          Update password
        </Button>
      </CardContent>
    </Card>
  );
};

export default ChangePasswordForm;

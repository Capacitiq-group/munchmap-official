import { useState } from "react";
import { User } from "@/types";
import { useUpdateNotificationPreferences } from "@/api/MyUserApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Bell } from "lucide-react";

type Props = {
  user: User;
};

const NotificationSettings = ({ user }: Props) => {
  const { updatePreferences } = useUpdateNotificationPreferences();
  const [prefs, setPrefs] = useState({
    orderUpdates: user.notificationPreferences?.orderUpdates ?? true,
    marketingEmails: user.notificationPreferences?.marketingEmails ?? false,
  });

  const handleToggle = (key: keyof typeof prefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    updatePreferences(next);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label>Order updates</Label>
            <p className="text-sm text-muted-foreground">
              Status changes on your orders — accepted, out for delivery, delivered.
            </p>
          </div>
          <Switch
            checked={prefs.orderUpdates}
            onCheckedChange={(v) => handleToggle("orderUpdates", v)}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label>Marketing emails</Label>
            <p className="text-sm text-muted-foreground">
              Offers, new restaurants, and other things you might like.
            </p>
          </div>
          <Switch
            checked={prefs.marketingEmails}
            onCheckedChange={(v) => handleToggle("marketingEmails", v)}
          />
        </div>
        <p className="text-xs text-muted-foreground pt-2 border-t">
          These preferences are saved, but Munchmap doesn't send any emails yet — no email
          provider is wired up in this build. They're ready for when it is.
        </p>
      </CardContent>
    </Card>
  );
};

export default NotificationSettings;

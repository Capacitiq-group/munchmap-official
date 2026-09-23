import { useState } from "react";
import { Restaurant } from "@/types";
import {
  useUpdateRestaurantProfileSettings,
  useUpdateRestaurantNotificationPreferences,
} from "@/api/MyRestaurantApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Button } from "./ui/button";
import { Phone, Mail, MapPin, Link2, Clock, Bell } from "lucide-react";

type Props = {
  restaurant: Restaurant;
};

const DAYS: { key: keyof NonNullable<Restaurant["openingHours"]>; label: string }[] = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const RestaurantSettingsTab = ({ restaurant }: Props) => {
  const { updateProfileSettings, isLoading: isSavingProfile } =
    useUpdateRestaurantProfileSettings();
  const { updateNotificationPreferences, isLoading: isSavingPrefs } =
    useUpdateRestaurantNotificationPreferences();

  const [phoneNumber, setPhoneNumber] = useState(restaurant.phoneNumber || "");
  const [email, setEmail] = useState(restaurant.email || "");
  const [streetAddress, setStreetAddress] = useState(restaurant.address?.streetAddress || "");
  const [postalCode, setPostalCode] = useState(restaurant.address?.postalCode || "");
  const [socialLinks, setSocialLinks] = useState({
    website: restaurant.socialLinks?.website || "",
    instagram: restaurant.socialLinks?.instagram || "",
    facebook: restaurant.socialLinks?.facebook || "",
    twitter: restaurant.socialLinks?.twitter || "",
    whatsapp: restaurant.socialLinks?.whatsapp || "",
  });
  const [openingHours, setOpeningHours] = useState(
    restaurant.openingHours ||
      DAYS.reduce(
        (acc, d) => ({ ...acc, [d.key]: { isOpen: false, open: "09:00", close: "21:00" } }),
        {} as NonNullable<Restaurant["openingHours"]>
      )
  );
  const [notificationPrefs, setNotificationPrefs] = useState({
    newOrderEmail: restaurant.notificationPreferences?.newOrderEmail ?? true,
    reviewEmail: restaurant.notificationPreferences?.reviewEmail ?? true,
    payoutEmail: restaurant.notificationPreferences?.payoutEmail ?? true,
  });

  const handleSaveContact = () => {
    updateProfileSettings({
      phoneNumber,
      email,
      address: { streetAddress, postalCode },
    });
  };

  const handleSaveSocial = () => {
    updateProfileSettings({ socialLinks });
  };

  const handleSaveHours = () => {
    updateProfileSettings({ openingHours });
  };

  const handleTogglePref = (key: keyof typeof notificationPrefs, value: boolean) => {
    const next = { ...notificationPrefs, [key]: value };
    setNotificationPrefs(next);
    updateNotificationPreferences(next);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Phone className="h-5 w-5" />
            Contact & address
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground -mt-1">
            The street address is also what couriers use as your pickup point for delivery
            orders — keep it accurate.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> Phone number
              </Label>
              <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> Contact email
              </Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Shown to customers, can differ from your login email"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Street address
              </Label>
              <Input value={streetAddress} onChange={(e) => setStreetAddress(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Postal code</Label>
              <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
            </div>
          </div>
          <Button onClick={handleSaveContact} disabled={isSavingProfile} className="bg-munchmap-carrot">
            Save contact details
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Link2 className="h-5 w-5" />
            Social links
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {(["website", "instagram", "facebook", "twitter"] as const).map((key) => (
              <div key={key} className="space-y-1">
                <Label className="capitalize">{key}</Label>
                <Input
                  value={socialLinks[key]}
                  onChange={(e) => setSocialLinks({ ...socialLinks, [key]: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            ))}
            <div className="space-y-1">
              <Label>WhatsApp number</Label>
              <Input
                value={socialLinks.whatsapp}
                onChange={(e) => setSocialLinks({ ...socialLinks, whatsapp: e.target.value })}
                placeholder="+27 82 123 4567"
              />
            </div>
          </div>
          <Button onClick={handleSaveSocial} disabled={isSavingProfile} className="bg-munchmap-carrot">
            Save social links
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-5 w-5" />
            Opening hours
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {DAYS.map(({ key, label }) => {
            const day = openingHours[key] || { isOpen: false, open: "09:00", close: "21:00" };
            return (
              <div key={key} className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 w-32 shrink-0">
                  <Switch
                    checked={day.isOpen}
                    onCheckedChange={(checked) =>
                      setOpeningHours({ ...openingHours, [key]: { ...day, isOpen: checked } })
                    }
                  />
                  <span className="text-sm">{label}</span>
                </div>
                {day.isOpen ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={day.open || "09:00"}
                      onChange={(e) =>
                        setOpeningHours({
                          ...openingHours,
                          [key]: { ...day, open: e.target.value },
                        })
                      }
                      className="w-32"
                    />
                    <span className="text-sm text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={day.close || "21:00"}
                      onChange={(e) =>
                        setOpeningHours({
                          ...openingHours,
                          [key]: { ...day, close: e.target.value },
                        })
                      }
                      className="w-32"
                    />
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Closed</span>
                )}
              </div>
            );
          })}
          <Button onClick={handleSaveHours} disabled={isSavingProfile} className="bg-munchmap-carrot">
            Save opening hours
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>New order alerts</Label>
            <Switch
              checked={notificationPrefs.newOrderEmail}
              onCheckedChange={(v) => handleTogglePref("newOrderEmail", v)}
              disabled={isSavingPrefs}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>New review alerts</Label>
            <Switch
              checked={notificationPrefs.reviewEmail}
              onCheckedChange={(v) => handleTogglePref("reviewEmail", v)}
              disabled={isSavingPrefs}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>Payout alerts</Label>
            <Switch
              checked={notificationPrefs.payoutEmail}
              onCheckedChange={(v) => handleTogglePref("payoutEmail", v)}
              disabled={isSavingPrefs}
            />
          </div>
          <p className="text-xs text-muted-foreground pt-2 border-t">
            These preferences are saved, but Munchmap doesn't send any emails yet — no email
            provider is wired up in this build. They're ready for when it is.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default RestaurantSettingsTab;

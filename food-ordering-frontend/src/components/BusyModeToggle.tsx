import { useState } from "react";
import { Restaurant } from "@/types";
import { useUpdateBusyMode } from "@/api/MyRestaurantApi";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Coffee } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  restaurant: Restaurant;
};

const DURATION_PRESETS = [
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "2 hours", minutes: 120 },
  { label: "Until I turn it off", minutes: undefined },
];

const BusyModeToggle = ({ restaurant }: Props) => {
  const { updateBusyMode, isLoading } = useUpdateBusyMode();
  const [selectedDuration, setSelectedDuration] = useState<number | undefined>(30);
  const [message, setMessage] = useState(restaurant.busyMode?.message || "");
  const [showSetup, setShowSetup] = useState(false);

  const isBusy = restaurant.isBusy ?? restaurant.busyMode?.isBusy ?? false;

  const handleToggle = async (checked: boolean) => {
    if (checked) {
      setShowSetup(true);
      return;
    }
    await updateBusyMode({ isBusy: false });
    setShowSetup(false);
  };

  const handleConfirmBusy = async () => {
    await updateBusyMode({
      isBusy: true,
      durationMinutes: selectedDuration,
      message: message.trim() || undefined,
    });
    setShowSetup(false);
  };

  return (
    <Card className={cn(isBusy && "border-munchmap-tomato/50 bg-munchmap-tomato/5")}>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee className="h-5 w-5 text-munchmap-carrot" />
            <div>
              <Label className="text-base">Busy mode</Label>
              <p className="text-sm text-muted-foreground">
                Temporarily stop taking new orders — your listing stays visible, customers just
                can't check out until you turn this off.
              </p>
            </div>
          </div>
          <Switch checked={isBusy} onCheckedChange={handleToggle} disabled={isLoading} />
        </div>

        {isBusy && restaurant.busyMode?.busyUntil && (
          <p className="text-sm text-munchmap-tomato">
            Resumes automatically at{" "}
            {new Date(restaurant.busyMode.busyUntil).toLocaleTimeString("en-ZA", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
        {isBusy && !restaurant.busyMode?.busyUntil && (
          <p className="text-sm text-munchmap-tomato">
            Paused indefinitely — turn the switch back on above when you're ready.
          </p>
        )}

        {showSetup && (
          <div className="space-y-3 border-t pt-4">
            <div className="space-y-2">
              <Label>How long?</Label>
              <div className="flex flex-wrap gap-2">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSelectedDuration(preset.minutes)}
                    className={cn(
                      "text-sm rounded-full px-3 py-1.5 border",
                      selectedDuration === preset.minutes
                        ? "bg-munchmap-carrot text-white border-munchmap-carrot"
                        : "bg-white hover:bg-muted"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Message to customers (optional)</Label>
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Kitchen is slammed — back shortly!"
                maxLength={200}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleConfirmBusy}
                disabled={isLoading}
                className="bg-munchmap-tomato hover:bg-munchmap-tomato/90"
              >
                Pause orders
              </Button>
              <Button variant="ghost" onClick={() => setShowSetup(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BusyModeToggle;

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "@/api/admin";
import { AdminRestaurant, OverallStatus } from "@/types";
import { Badge, Card, statusTone } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Clock, RefreshCw } from "lucide-react";

const FILTERS: { label: string; value: OverallStatus | "all" }[] = [
  { label: "Pending review", value: "pending_review" },
  { label: "In progress", value: "in_progress" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All", value: "all" },
];

const RestaurantsListPage = () => {
  const [filter, setFilter] = useState<OverallStatus | "all">("pending_review");
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    try {
      const data = await api.listRestaurants(filter === "all" ? undefined : filter);
      setRestaurants(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Restaurant verification queue</h1>
        <button
          onClick={load}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "whitespace-nowrap rounded-full px-3 py-1.5 text-sm border",
              filter === f.value
                ? "bg-munchmap-carrot text-white border-munchmap-carrot"
                : "bg-white hover:bg-muted"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading...</p>
      ) : restaurants.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing here right now.</p>
      ) : (
        <div className="grid gap-3">
          {restaurants.map((r) => (
            <Link key={r._id} to={`/restaurants/${r._id}`}>
              <Card className="p-4 flex items-center justify-between hover:border-munchmap-carrot transition-colors">
                <div>
                  <p className="font-medium">{r.restaurantName}</p>
                  <p className="text-sm text-muted-foreground">
                    {r.city} &middot; {r.user?.email}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {r.verification.submittedAt && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(r.verification.submittedAt).toLocaleDateString()}
                    </span>
                  )}
                  <Badge tone={statusTone(r.verification.overallStatus)}>
                    {r.verification.overallStatus.replace("_", " ")}
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default RestaurantsListPage;

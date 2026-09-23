import { Restaurant } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { CheckCircle2, AlertTriangle, Info, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  restaurant: Restaurant;
};

type CheckStatus = "pass" | "warn" | "info";

type Check = {
  status: CheckStatus;
  label: string;
  tip: string;
};

/**
 * Deliberately a plain rule-based checklist, not an AI tool — every check
 * here is something concretely fixable in the "Manage Restaurant" tab, and
 * the reasoning is visible rather than a black-box "score."
 */
const runChecks = (restaurant: Restaurant): Check[] => {
  const checks: Check[] = [];
  const descLength = restaurant.description?.trim().length ?? 0;

  if (descLength === 0) {
    checks.push({
      status: "warn",
      label: "No description yet",
      tip: "Add a description in Manage Restaurant — it's what shows up in search results and helps customers decide to order.",
    });
  } else if (descLength < 50) {
    checks.push({
      status: "warn",
      label: "Description is quite short",
      tip: `${descLength} characters — aim for 50-160 so search engines have enough to work with.`,
    });
  } else if (descLength > 160) {
    checks.push({
      status: "info",
      label: "Description is longer than search engines typically show",
      tip: `${descLength} characters — the first ~160 are what usually appears in search results, so make sure that opening part counts.`,
    });
  } else {
    checks.push({
      status: "pass",
      label: "Description length is in the sweet spot",
      tip: `${descLength} characters.`,
    });
  }

  if (restaurant.cuisines.length < 3) {
    checks.push({
      status: "warn",
      label: "Only tagged with " + restaurant.cuisines.length + " cuisine" + (restaurant.cuisines.length === 1 ? "" : "s"),
      tip: "Restaurants with 3+ relevant cuisine tags show up in more searches.",
    });
  } else {
    checks.push({
      status: "pass",
      label: `Tagged with ${restaurant.cuisines.length} cuisines`,
      tip: "Good coverage for search matching.",
    });
  }

  if (restaurant.menuItems.length < 3) {
    checks.push({
      status: "warn",
      label: "Menu has fewer than 3 items",
      tip: "A fuller menu gives search engines (and hungry customers) more to find you by.",
    });
  } else {
    checks.push({
      status: "pass",
      label: `${restaurant.menuItems.length} menu items listed`,
      tip: "",
    });
  }

  if (!restaurant.reviewCount) {
    checks.push({
      status: "info",
      label: "No reviews yet",
      tip: "Reviews improve both your search ranking and how likely customers are to order — they'll come with your first orders.",
    });
  } else {
    checks.push({
      status: "pass",
      label: `${restaurant.reviewCount} review${restaurant.reviewCount === 1 ? "" : "s"} (${restaurant.averageRating?.toFixed(1)}★ average)`,
      tip: "",
    });
  }

  if (restaurant.slug) {
    checks.push({
      status: "pass",
      label: "Your listing has a clean, keyword-rich URL",
      tip: `/detail/.../${restaurant.slug}`,
    });
  }

  return checks;
};

const STATUS_ICON: Record<CheckStatus, JSX.Element> = {
  pass: <CheckCircle2 className="h-4 w-4 text-munchmap-forest" />,
  warn: <AlertTriangle className="h-4 w-4 text-munchmap-tomato" />,
  info: <Info className="h-4 w-4 text-muted-foreground" />,
};

const SeoAssistant = ({ restaurant }: Props) => {
  const checks = runChecks(restaurant);
  const passCount = checks.filter((c) => c.status === "pass").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          SEO checklist
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {passCount} of {checks.length} looking good. These are simple, concrete things you
          control — not a black-box score.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {checks.map((check) => (
          <div key={check.label} className="flex items-start gap-2">
            {STATUS_ICON[check.status]}
            <div>
              <p
                className={cn(
                  "text-sm font-medium",
                  check.status === "warn" && "text-munchmap-tomato"
                )}
              >
                {check.label}
              </p>
              {check.tip && <p className="text-xs text-muted-foreground">{check.tip}</p>}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default SeoAssistant;

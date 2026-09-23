import { Restaurant } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Dot, Clock, Phone, Globe, Instagram, Facebook, Twitter } from "lucide-react";

function chunkArray<T>(arr: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

const getTodayHours = (openingHours: Restaurant["openingHours"]) => {
  if (!openingHours) return null;
  const todayKey = DAY_KEYS[new Date().getDay()];
  return openingHours[todayKey] || null;
};

const isOpenNow = (openingHours: Restaurant["openingHours"]): boolean | null => {
  const today = getTodayHours(openingHours);
  if (!today || !today.isOpen || !today.open || !today.close) return today ? false : null;
  const now = new Date();
  const [openH, openM] = today.open.split(":").map(Number);
  const [closeH, closeM] = today.close.split(":").map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= openH * 60 + openM && nowMinutes < closeH * 60 + closeM;
};

type Props = {
  restaurant: Restaurant;
};

const RestaurantInfo = ({ restaurant }: Props) => {
  const todayHours = getTodayHours(restaurant.openingHours);
  const openNow = isOpenNow(restaurant.openingHours);
  const social = restaurant.socialLinks;

  return (
    <Card className="border-sla">
      <CardHeader>
        <CardTitle className="text-3xl font-bold tracking-tight">
          {restaurant.restaurantName}
        </CardTitle>
        <CardDescription>
          {restaurant.city}, {restaurant.country}
        </CardDescription>
        {restaurant.description && (
          <p className="text-sm text-foreground/80 pt-1">{restaurant.description}</p>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {chunkArray(restaurant.cuisines, 10).map((row, rowIdx) => (
          <div className="flex flex-wrap gap-x-2" key={rowIdx}>
            {row.map((item, index) => (
              <span className="flex items-center" key={item + index}>
                <span>{item}</span>
                {index < row.length - 1 && <Dot />}
              </span>
            ))}
          </div>
        ))}

        {todayHours && (
          <div className="flex items-center gap-1.5 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {openNow === true && (
              <span className="text-munchmap-forest font-medium">
                Open now · {todayHours.open}–{todayHours.close}
              </span>
            )}
            {openNow === false && todayHours.isOpen && (
              <span className="text-muted-foreground">
                Closed now · opens {todayHours.open}
              </span>
            )}
            {!todayHours.isOpen && (
              <span className="text-muted-foreground">Closed today</span>
            )}
          </div>
        )}

        {restaurant.phoneNumber && (
          <a
            href={`tel:${restaurant.phoneNumber}`}
            className="flex items-center gap-1.5 text-sm hover:text-munchmap-carrot w-fit"
          >
            <Phone className="h-4 w-4" /> {restaurant.phoneNumber}
          </a>
        )}

        {(social?.website || social?.instagram || social?.facebook || social?.twitter) && (
          <div className="flex items-center gap-3 pt-1">
            {social?.website && (
              <a href={social.website} target="_blank" rel="noreferrer" aria-label="Website">
                <Globe className="h-5 w-5 text-muted-foreground hover:text-munchmap-carrot" />
              </a>
            )}
            {social?.instagram && (
              <a href={social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Instagram className="h-5 w-5 text-muted-foreground hover:text-munchmap-carrot" />
              </a>
            )}
            {social?.facebook && (
              <a href={social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <Facebook className="h-5 w-5 text-muted-foreground hover:text-munchmap-carrot" />
              </a>
            )}
            {social?.twitter && (
              <a href={social.twitter} target="_blank" rel="noreferrer" aria-label="Twitter">
                <Twitter className="h-5 w-5 text-muted-foreground hover:text-munchmap-carrot" />
              </a>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RestaurantInfo;

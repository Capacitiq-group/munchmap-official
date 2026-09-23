import { Restaurant } from "@/types";
import { useGetMyShortLink } from "@/api/ShortLinkApi";
import QrCodeCard from "./QrCodeCard";
import SeoAssistant from "./SeoAssistant";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { QrCode } from "lucide-react";

type Props = {
  restaurant: Restaurant;
};

const MarketingTab = ({ restaurant }: Props) => {
  const { shortLink, isLoading } = useGetMyShortLink(true);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Your QR code &amp; link
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Print this on table tents, flyers, or your storefront window — scanning it takes
            customers straight to your Munchmap menu.
          </p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : shortLink ? (
            <QrCodeCard value={shortLink.url} displayLabel={shortLink.url} size={240} />
          ) : (
            <p className="text-sm text-muted-foreground">Unable to load your link right now.</p>
          )}
        </CardContent>
      </Card>

      <SeoAssistant restaurant={restaurant} />
    </div>
  );
};

export default MarketingTab;

import { Helmet } from "react-helmet-async";
import { Restaurant } from "@/types";

type Props = {
  restaurant: Restaurant;
};

/**
 * NOTE on what this actually achieves: this app is a client-rendered SPA.
 * Googlebot executes JavaScript and will see these tags, so this genuinely
 * helps Google indexing and rich-result eligibility. It does NOT help link
 * previews on WhatsApp/Twitter/Facebook/Slack, or crawlers that don't run
 * JS — those fetch raw HTML and never see anything react-helmet-async
 * injects. Fixing that properly needs server-side rendering or
 * pre-rendering, which is a real infrastructure change, not something this
 * component can paper over.
 */
const RestaurantSeo = ({ restaurant }: Props) => {
  const canonicalUrl = `${window.location.origin}/detail/${restaurant._id}${
    restaurant.slug ? `/${restaurant.slug}` : ""
  }`;

  const description =
    restaurant.description?.trim() ||
    `Order from ${restaurant.restaurantName} in ${restaurant.city} — ${restaurant.cuisines
      .slice(0, 3)
      .join(", ")} on Munchmap.`;
  const truncatedDescription =
    description.length > 160 ? `${description.slice(0, 157)}...` : description;

  const title = `${restaurant.restaurantName} — Order Online | Munchmap`;

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: restaurant.restaurantName,
    description: truncatedDescription,
    image: restaurant.imageUrl,
    servesCuisine: restaurant.cuisines,
    address: {
      "@type": "PostalAddress",
      addressLocality: restaurant.city,
      addressCountry: restaurant.country,
    },
    url: canonicalUrl,
  };

  if (restaurant.reviewCount && restaurant.reviewCount > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: restaurant.averageRating,
      reviewCount: restaurant.reviewCount,
    };
  }

  if (restaurant.phoneNumber) {
    jsonLd.telephone = restaurant.phoneNumber;
  }

  const DAY_SCHEMA: Record<string, string> = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
  };

  if (restaurant.openingHours) {
    const spec = Object.entries(restaurant.openingHours)
      .filter(([, hours]) => hours?.isOpen && hours.open && hours.close)
      .map(([day, hours]) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAY_SCHEMA[day],
        opens: hours!.open,
        closes: hours!.close,
      }));
    if (spec.length > 0) {
      jsonLd.openingHoursSpecification = spec;
    }
  }

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={truncatedDescription} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:title" content={title} />
      <meta property="og:description" content={truncatedDescription} />
      <meta property="og:image" content={restaurant.imageUrl} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content="website" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={truncatedDescription} />
      <meta name="twitter:image" content={restaurant.imageUrl} />

      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
};

export default RestaurantSeo;

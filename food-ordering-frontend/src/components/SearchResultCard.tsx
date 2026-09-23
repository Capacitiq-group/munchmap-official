import { Restaurant } from "@/types";
import { Link } from "react-router-dom";
import { AspectRatio } from "./ui/aspect-ratio";
import { Badge } from "./ui/badge";
import { Banknote, Clock, Coffee, Dot, Star } from "lucide-react";

type Props = {
  restaurant: Restaurant;
};

const SearchResultCard = ({ restaurant }: Props) => {
  return (
    <Link
      to={`/detail/${restaurant._id}`}
      className="grid lg:grid-cols-[2fr_3fr] gap-5 group"
    >
      <AspectRatio ratio={16 / 9}>
        <img
          src={restaurant.imageUrl}
          className="rounded-md w-full h-full object-cover"
        />
      </AspectRatio>
      <div>
        <h3 className="text-2xl font-bold tracking-tight mb-2 group-hover:text-munchmap-tomato">
          {restaurant.restaurantName}
        </h3>
        {restaurant.isBusy && (
          <Badge variant="outline" className="gap-1 mb-2 text-munchmap-tomato border-munchmap-tomato/40">
            <Coffee className="h-3 w-3" /> Busy right now
          </Badge>
        )}
        {!!restaurant.reviewCount && (
          <div className="flex items-center gap-1 text-sm mb-2 -mt-1">
            <Star className="h-4 w-4 fill-munchmap-sunshine text-munchmap-sunshine" />
            <span className="font-medium">{restaurant.averageRating?.toFixed(1)}</span>
            <span className="text-muted-foreground">({restaurant.reviewCount})</span>
          </div>
        )}
        <div id="card-content" className="grid md:grid-cols-2 gap-2">
          <div className="flex flex-row flex-wrap">
            {restaurant.cuisines.map((item, index) => (
              <span className="flex" key={item + index}>
                <span>{item}</span>
                {index < restaurant.cuisines.length - 1 && <Dot />}
              </span>
            ))}
          </div>
          <div className="flex gap-2 flex-col">
            <div className="flex items-center gap-1 text-green-600">
              <Clock className="text-green-600" />
              {restaurant.estimatedDeliveryTime} mins
            </div>
            <div className="flex items-center gap-1">
              <Banknote />
              Delivery from R{(restaurant.deliveryPrice / 100).toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default SearchResultCard;

import { Link } from "react-router-dom";
import MobileNav from "./MobileNav";
import MainNav from "./MainNav";

const Header = () => {
  return (
    <div className="border-b-2 border-b-munchmap-carrot min-h-[72px] flex items-center shrink-0 pt-safe">
      <div className="container mx-auto flex justify-between items-center w-full py-3">
        <Link
          to="/"
          className="text-3xl font-bold tracking-tight text-munchmap-carrot"
        >
          Munchmap
        </Link>
        <div className="md:hidden">
          <MobileNav />
        </div>
        <div className="hidden md:block">
          <MainNav />
        </div>
      </div>
    </div>
  );
};

export default Header;

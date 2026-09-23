import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui";
import { LogOut } from "lucide-react";

const Layout = ({ children }: { children: ReactNode }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b-2 border-b-munchmap-carrot pt-safe">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-bold text-xl text-munchmap-carrot">
            Munchmap <span className="text-munchmap-forest font-normal text-base">Admin</span>
          </Link>
          <nav className="hidden md:flex items-center gap-4 text-sm">
            <Link to="/" className="hover:text-munchmap-carrot">
              Restaurants
            </Link>
            <Link to="/reviews" className="hover:text-munchmap-carrot">
              Reviews
            </Link>
          </nav>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground hidden sm:inline">{user.email}</span>
              <Button variant="outline" onClick={logout} className="gap-1.5">
                <LogOut className="h-4 w-4" /> Log out
              </Button>
            </div>
          )}
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 pb-safe">{children}</main>
    </div>
  );
};

export default Layout;

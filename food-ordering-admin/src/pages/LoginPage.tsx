import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button, Card } from "@/components/ui";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: any) {
      const data = err.response?.data?.message;
      const message = Array.isArray(data)
        ? data.map((d: any) => d.msg || JSON.stringify(d)).join(", ")
        : data || err.message || "Login failed";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-munchmap-cream/30 px-4 pt-safe pb-safe">
      <Card className="w-full max-w-sm p-6 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-munchmap-carrot">Munchmap Admin</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Restaurant verification &amp; review
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
              autoComplete="email"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-sm text-munchmap-tomato">{error}</p>}
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Signing in..." : "Sign in"}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground text-center">
          Uses your normal Munchmap account — it just needs{" "}
          <code className="bg-muted px-1 rounded">isAdmin: true</code> set on it.
        </p>
      </Card>
    </div>
  );
};

export default LoginPage;

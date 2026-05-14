import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAppSelector } from "@/lib/redux/hooks";

export const Route = createFileRoute("/")({
  component: IndexRedirect,
});

function IndexRedirect() {
  const username = useAppSelector((s) => s.auth.username);
  const navigate = useNavigate();
  useEffect(() => {
    navigate({ to: username ? "/app/dashboard" : "/login", replace: true });
  }, [username, navigate]);
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
      Chargement…
    </div>
  );
}

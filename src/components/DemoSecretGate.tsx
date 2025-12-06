"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/ui/logo";

const DEMO_SECRET_KEY = "clinix_demo_authenticated";

// Routes that bypass the demo secret gate
const PUBLIC_ROUTES = ["/why-clinix", "/privacy-policy", "/book"];

interface DemoSecretGateProps {
  children: React.ReactNode;
}

export default function DemoSecretGate({ children }: DemoSecretGateProps) {
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [secretInput, setSecretInput] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Check if current route is public (exact match or starts with public route)
  const isPublicRoute = PUBLIC_ROUTES.some(route => {
    const currentPath = pathname || "";
    return currentPath === route || currentPath.startsWith(route + "/");
  });

  useEffect(() => {
    // Check if user is already authenticated in this session
    const authenticated = sessionStorage.getItem(DEMO_SECRET_KEY);
    if (authenticated === "true") {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!secretInput.trim()) {
      setError("Please enter the Beta secret");
      return;
    }

    try {
      // Verify the secret with the server
      const response = await fetch("/api/verify-demo-secret", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ secret: secretInput }),
      });

      if (response.ok) {
        // Store authentication in session storage (cleared when browser closes)
        sessionStorage.setItem(DEMO_SECRET_KEY, "true");
        setIsAuthenticated(true);
        setSecretInput("");
      } else {
        setError("Invalid demo secret. Please try again.");
      }
    } catch (error) {
      setError("An error occurred. Please try again.");
    }
  };

  const toggleSecretVisibility = () => {
    setShowSecret(!showSecret);
  };

  // Skip authentication for public routes
  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-40">
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent dark:via-white/[0.02] bg-[length:60px_60px] bg-repeat"
          style={{
            backgroundImage: `radial-gradient(circle at 30px 30px, rgba(156,146,172,0.03) 1px, transparent 1px)`,
          }}
        />
      </div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-32 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-600/20 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-emerald-400/10 to-teal-600/10 rounded-full blur-3xl animate-pulse delay-500" />
      </div>

      <Dialog open={!isAuthenticated} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <DialogHeader className="text-center space-y-4">
            <div className="flex justify-center mb-2">
              <Logo size="md" />
            </div>
            <DialogTitle className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
              <Lock className="h-6 w-6 text-blue-600" />
              Beta Access Required
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-6">
            <p className="text-gray-600 text-center text-sm">
              This is a Beta environment. Please enter the Beta secret to continue.
            </p>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="secret" className="text-sm font-medium text-gray-700">
                  Demo Secret
                </Label>
                <div className="relative">
                  <Input
                    id="secret"
                    type={showSecret ? "text" : "password"}
                    value={secretInput}
                    onChange={(e) => setSecretInput(e.target.value)}
                    placeholder="Enter Beta secret"
                    className="pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={toggleSecretVisibility}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showSecret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              
              {error && (
                <p className="text-red-600 text-sm text-center">{error}</p>
              )}
              
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={!secretInput.trim()}
              >
                Continue to Clinix
              </Button>
            </form>
            
            <div className="text-center text-xs text-gray-500 mt-4">
              Access will be remembered until you close your browser
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

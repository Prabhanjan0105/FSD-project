"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, ArrowRight, Loader2 } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui";

const QUICK_ROLES = [
  {
    role: "Admin",
    email: "admin@parkwise.edu",
    pw: "admin123",
    dest: "/admin",
    badge: "Full Access",
  },
  {
    role: "Enforcement",
    email: "officer@parkwise.edu",
    pw: "officer123",
    dest: "/enforcement",
    badge: "Field Reporting",
  },
  {
    role: "Reviewer",
    email: "reviewer@parkwise.edu",
    pw: "reviewer123",
    dest: "/review",
    badge: "Verify & Warnings",
  },
  {
    role: "Vehicle Owner (Student)",
    email: "student@parkwise.edu",
    pw: "student123",
    dest: "/dashboard",
    badge: "View & Appeal",
  },
  {
    role: "Finance Officer",
    email: "finance@parkwise.edu",
    pw: "finance123",
    dest: "/finance",
    badge: "Payment Audit",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggingInAs, setLoggingInAs] = useState<string | null>(null);

  function getDestinationForEmail(em: string) {
    const lower = em.toLowerCase().trim();
    if (lower.includes("admin")) return "/admin";
    if (lower.includes("officer") || lower.includes("enforcement")) return "/enforcement";
    if (lower.includes("reviewer")) return "/review";
    if (lower.includes("student") || lower.includes("owner")) return "/dashboard";
    if (lower.includes("finance")) return "/finance";
    return callbackUrl === "/login" ? "/" : callbackUrl;
  }

  async function handleQuickLogin(targetEmail: string, targetPass: string, dest: string, roleName: string) {
    setEmail(targetEmail);
    setPassword(targetPass);
    setError("");
    setLoading(true);
    setLoggingInAs(roleName);

    try {
      const result = await signIn("credentials", {
        email: targetEmail,
        password: targetPass,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password");
        setLoading(false);
        setLoggingInAs(null);
      } else {
        window.location.href = dest;
      }
    } catch {
      setError("An unexpected error occurred");
      setLoading(false);
      setLoggingInAs(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password");
        setLoading(false);
      } else {
        window.location.href = getDestinationForEmail(email);
      }
    } catch {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-200">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md">
            <Car className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">
            Parkwise
          </CardTitle>
          <CardDescription>
            Campus Parking Enforcement & Appeals Platform
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
                {error}
              </div>
            )}

            {loggingInAs && (
              <div className="flex items-center gap-2 rounded-md bg-blue-50 p-3 text-xs text-blue-700 border border-blue-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Signing in as <strong>{loggingInAs}</strong>...</span>
              </div>
            )}

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@parkwise.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                disabled={loading}
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </CardContent>

          <CardFooter className="flex-col gap-3 pt-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && !loggingInAs ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>
            <p className="text-xs text-gray-400 text-center">
              Campus parking pilot • Human verification required
            </p>
          </CardFooter>
        </form>
      </Card>

      {/* 1-Click Role Switcher Card */}
      <div className="fixed bottom-4 right-4 rounded-xl border border-gray-200 bg-white p-4 shadow-2xl max-w-xs w-full">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            1-Click Role Switcher
          </p>
          <span className="text-[10px] bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
            Dev Mode
          </span>
        </div>
        <p className="text-[11px] text-gray-400 mb-3">
          Click any role below to instantly log in:
        </p>

        <div className="space-y-1.5">
          {QUICK_ROLES.map((cred) => (
            <button
              key={cred.role}
              type="button"
              disabled={loading}
              className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-blue-50 border border-gray-100 hover:border-blue-200 group disabled:opacity-50"
              onClick={() => handleQuickLogin(cred.email, cred.pw, cred.dest, cred.role)}
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-gray-900 group-hover:text-blue-600">
                    {cred.role}
                  </span>
                </div>
                <span className="text-[10px] text-gray-400 block truncate">
                  {cred.email}
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-blue-600 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

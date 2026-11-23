"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, ArrowRight, Loader2, Sparkles } from "lucide-react";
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
    emoji: "👑",
  },
  {
    role: "Enforcement",
    email: "officer@parkwise.edu",
    pw: "officer123",
    dest: "/enforcement",
    badge: "Field Reporting",
    emoji: "🛡️",
  },
  {
    role: "Reviewer",
    email: "reviewer@parkwise.edu",
    pw: "reviewer123",
    dest: "/review",
    badge: "Verify & Warnings",
    emoji: "🔍",
  },
  {
    role: "Student (Vehicle Owner)",
    email: "student@parkwise.edu",
    pw: "student123",
    dest: "/dashboard",
    badge: "View & Appeal",
    emoji: "🎓",
  },
  {
    role: "Finance Officer",
    email: "finance@parkwise.edu",
    pw: "finance123",
    dest: "/finance",
    badge: "Payment Audit",
    emoji: "💼",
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
        router.push(dest);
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 relative overflow-hidden">
      {/* Background parking lot decoration */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-10 left-10 text-8xl">🅿️</div>
        <div className="absolute top-40 right-20 text-6xl">🚗</div>
        <div className="absolute bottom-20 left-1/4 text-7xl">🏫</div>
        <div className="absolute top-1/3 right-1/3 text-5xl">🛣️</div>
        <div className="absolute bottom-40 right-10 text-6xl">🚙</div>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-white/10 bg-white/95 backdrop-blur-xl relative z-10">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-xl shadow-blue-500/30">
            <Car className="h-9 w-9" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">
            🅿️ ParkWise
          </CardTitle>
          <CardDescription className="text-sm">
            Campus Parking Enforcement & Appeals Platform 🎓
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200 flex items-center gap-2">
                <span>❌</span> {error}
              </div>
            )}

            {loggingInAs && (
              <div className="flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-xs text-blue-700 border border-blue-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Signing in as <strong>{loggingInAs}</strong>... ✨</span>
              </div>
            )}

            <div>
              <Label htmlFor="email">📧 Email</Label>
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
              <Label htmlFor="password">🔑 Password</Label>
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
            <Button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg shadow-blue-500/25" disabled={loading}>
              {loading && !loggingInAs ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>🚀 Sign in</>
              )}
            </Button>
            <div className="w-full text-center border-t border-gray-100 pt-3">
              <Link
                href="/find-parking"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
              >
                <span>🚗 Driver? Find available parking spots now</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="text-xs text-gray-400 text-center">
              🏫 Campus parking pilot • Human verification required
            </p>
          </CardFooter>
        </form>
      </Card>

      {/* 1-Click Role Switcher Card */}
      <div className="fixed bottom-4 right-4 rounded-2xl border border-white/10 bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl max-w-xs w-full text-white z-20">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            Quick Role Login
          </p>
          <span className="text-[10px] bg-green-500/20 text-green-400 font-semibold px-2 py-0.5 rounded-full border border-green-500/30">
            🧪 Dev Mode
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mb-3">
          Click any role below to instantly log in:
        </p>

        <div className="space-y-1">
          {QUICK_ROLES.map((cred) => (
            <button
              key={cred.role}
              type="button"
              disabled={loading}
              className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left transition-all hover:bg-white/5 border border-white/5 hover:border-purple-500/30 group disabled:opacity-50"
              onClick={() => handleQuickLogin(cred.email, cred.pw, cred.dest, cred.role)}
            >
              <div className="min-w-0 pr-2 flex items-center gap-2">
                <span className="text-base">{cred.emoji}</span>
                <div>
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-purple-300 block">
                    {cred.role}
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {cred.email}
                  </span>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-purple-400 shrink-0 transition-colors" />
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

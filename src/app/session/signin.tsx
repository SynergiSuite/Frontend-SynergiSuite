import { RecoveryLink } from "@/components/reui/recovery-link";
import { getAuthErrorMessage, readAuthResponse } from "@/lib/auth-errors";
import { FormError } from "@/components/reui/form-error";
import React from "react";
import { useRouter } from "next/navigation";
import { loginSchema } from "./schema/loginSchema";
import { LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/global/buttons";
import { useState } from "react";
import { ZodError } from "zod";
import { CookieManager } from "@/lib/cookieManager";
import { toast } from "@/components/reui/sonner";

export default function Signin() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Upon submit
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    const data = {
      email,
      password: password,
    };

    try {
      const validation = loginSchema.safeParse(data);
      if (!validation.success) {
        setError(validation.error.issues[0]?.message || "Invalid Input");
        setIsLoading(false);
        return;
      }
      const userData = validation.data;

      const res = await fetch(`/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      });

      const responseData = await readAuthResponse<Awaited<ReturnType<Response["json"]>>>(
        res,
        "We could not sign you in. Please check your email and password and try again.",
        "signin",
      );

      CookieManager("set", "user-id", responseData.user_id);
      CookieManager("set", "access-token", responseData.access_token);
      CookieManager("set", "user-email", responseData.email);
      CookieManager("set", "user", responseData.name);

      const extractRoleName =
        responseData.role?.name ??
        responseData.role_name ??
        (typeof responseData.role === "string" ? responseData.role : undefined);

      const extractPrimaryRoleName =
        responseData.role?.primary_role?.name ??
        responseData.primary_role?.name ??
        responseData.primary_role_name ??
        (typeof responseData.primary_role === "string"
          ? responseData.primary_role
          : typeof responseData.role?.primary_role === "string"
          ? responseData.role.primary_role
          : undefined);

      if (extractRoleName) {
        CookieManager("set", "role", extractRoleName);
      }
      if (extractPrimaryRoleName) {
        CookieManager("set", "primary_role", String(extractPrimaryRoleName));
      }

      // If user is created and not verified
      if (responseData.verified === false) {
        // Request email verification
        const req = await fetch(
          `/api/auth/request-verification`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${responseData.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({}),
          },
        );
        if (!req.ok) {
          throw new Error(
            "Failed to request email verification. Try Again later.",
          );
        }
        CookieManager("set", "verify-token", responseData.access_token);
        router.push(`/sessions/verify`);
        toast.success("Logged in successfully, verification required.");

        // If user is verified, but does not have a business
      } else if (!responseData.business) {
        CookieManager("set", "register-token", responseData.access_token);
        router.push("/sessions/register");
        toast.success("Logged in successfully, registration required.");
      } else {
        const business =
          typeof responseData.business === "object" && responseData.business !== null
            ? responseData.business
            : null;
        const businessName = responseData.business_name ?? business?.name;
        const businessId =
          responseData.business_id ?? business?.business_id ?? business?.id ?? business?._id;

        if (!businessName || !businessId) {
          CookieManager("set", "register-token", responseData.access_token);
          router.push("/sessions/register");
          toast.success("Logged in successfully, registration required.");
          return;
        }

        CookieManager("set", "business-name", businessName);
        CookieManager("set", "business-id", businessId);
        if (extractRoleName) {
          CookieManager("set", "role", extractRoleName);
        }
        if (extractPrimaryRoleName) {
          CookieManager("set", "primary_role", String(extractPrimaryRoleName));
        }
        router.push("/dashboard");
        toast.success("Logged in successfully");
      }
      setError(null);
      setIsLoading(false);
    } catch (error) {
      if (error instanceof ZodError) {
        setError(error.issues[0]?.message || "Invalid input");
      } else {
        setError(getAuthErrorMessage(error, "Something went wrong. Please try again."));
      }
      setIsLoading(false);
    }
  };
  return (
    <>
      <form
        onSubmit={handleSubmit}
        action=""
        method="post"
        className="mx-auto w-[95%] sm:w-[90%] space-y-4 py-2"
      >
        {/* Error Alert */}
        {error && (
          <FormError title="Unable to sign in">{error}</FormError>
        )}

        {/* Email Input */}
        <div className="space-y-3 text-white">
          <label htmlFor="emailLogin" className="block text-xs font-semibold text-white/70 uppercase tracking-wider">
            Email Address
          </label>
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl flex items-center px-4 h-12 focus-within:border-[#5271ff]/60 focus-within:bg-white/[0.04] focus-within:shadow-[0_0_15px_rgba(82,113,255,0.15)] transition-all duration-300 group">
            <Mail size={18} className="text-white/40 group-focus-within:text-[#5271ff] transition-colors duration-300" aria-hidden="true" />
            <input
              type="email"
              name="email"
              value={email}
              id="emailLogin"
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              className="session-auth-input w-full bg-transparent focus:outline-none text-white placeholder-white/20 text-sm h-full pl-3"
              placeholder="example@gmail.com"
              required
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="space-y-3 text-white">
          <label htmlFor="passwordLogin" className="block text-xs font-semibold text-white/70 uppercase tracking-wider">
            Password
          </label>
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl flex items-center px-4 h-12 focus-within:border-[#5271ff]/60 focus-within:bg-white/[0.04] focus-within:shadow-[0_0_15px_rgba(82,113,255,0.15)] transition-all duration-300 group">
            <LockKeyhole size={18} className="text-white/40 group-focus-within:text-[#5271ff] transition-colors duration-300" aria-hidden="true" />
            <input
              type="password"
              name="password"
              id="passwordLogin"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              className="session-auth-input w-full bg-transparent focus:outline-none text-white placeholder-white/20 text-sm h-full pl-3"
              placeholder="••••••••••••"
              required
            />
          </div>
        </div>

        {/* Forgot Password */}
        <div className="pt-1 text-end">
          <RecoveryLink className="text-sm text-white/40 hover:text-white" />
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full mt-4 h-12 bg-gradient-to-r from-[#5271ff] to-[#3a4ec4] hover:from-[#6380ff] hover:to-[#4b60df] text-white font-semibold rounded-xl shadow-[0_4px_20px_rgba(82,113,255,0.15)] hover:shadow-[0_4px_25px_rgba(82,113,255,0.35)] active:scale-[0.98] transition-all duration-300 flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-sm"
        >
          {isLoading ? (
            <div className="flex items-center space-x-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Logging in...</span>
            </div>
          ) : (
            "Login"
          )}
        </Button>
      </form>
    </>
  );
}

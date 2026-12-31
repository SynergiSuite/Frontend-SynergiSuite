"use client";

import localFont from "next/font/local";
import dynamic from "next/dynamic";
import { jwtVerify } from "jose";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import LoaderCustom from "../components/ui/loader-custom";
import { CookieManager } from "@/lib/cookieManager";
import { Toaster } from "@/components/reui/sonner";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Logo from "@/assets/Logo.png";
import { RateLimitNotice } from "@/components/rate-limit-notice";
import { reportRateLimit } from "@/lib/rate-limit";

const Sidebar = dynamic(() => import("@/components/ui/sidebar"));
const Navbar = dynamic(() => import("@/components/ui/navbar"));
const RightSidebar = dynamic(() => import("@/app/projects/[projectName]/timeline/rightsidebar"));
const RealtimeProvider = dynamic(() => import("@/providers/RealtimeProvider"));

const access_secret = new TextEncoder().encode("synergi_user");

const protectedRoutes = [
  "/dashboard",
  "/employees",
  "/analytics",
  "/analytics/*",
  "/settings",
  "/projects",
  "/projects/*",
  "/clients",
  "/chatbot",
  "/crm",
  "/team",
  "/profile",
  "/teams",
  "/task",
  "/resources",
  "/resources/*",
  "/cloud",
  "/cloud/*",
  "/collab-station",
  "/collab-station/*",
  "/meetings",
  "/meetings/*",
  "/feedback",
  "/feedback/*",
  "/client",
  "/client/*",
  "/reports",
  "/reports/*"
];

const publicRoutes = ["/session", "/sessions", "/login", "/signup", "/forgot-password"];

const programmaticOnlyRoutes = [
  "/session/verify-code",
  "/sessions/verify",
  "/sessions/register",
  "/session/register-business",
];

const geistSans = localFont({
  src: "../../public/fonts/Geist[wght].woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "../../public/fonts/Geist[wght].woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

type WindowWithPatchedFetch = Window & {
  __ngrokFetchPatched?: boolean;
};

type ChatbotRightBarToggleEvent = CustomEvent<{
  isOpen: boolean;
}>;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathName = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isChatbotRightBarOpen, setIsChatbotRightBarOpen] = useState(false);
  const isChatbotRoute = pathName.startsWith("/chatbot");
  const isCollabRoute = pathName.startsWith("/collab-station");
  const usesV2WorkspaceSurface =
    pathName.startsWith("/employees") ||
    pathName.startsWith("/settings") ||
    pathName.startsWith("/teams") ||
    pathName.startsWith("/clients") ||
    pathName.startsWith("/projects") ||
    pathName.startsWith("/cloud") ||
    pathName.startsWith("/feedback") ||
    pathName.startsWith("/collab-station");

  useEffect(() => {
    const patchedWindow = window as WindowWithPatchedFetch;

    if (patchedWindow.__ngrokFetchPatched) {
      return;
    }

    const originalFetch = window.fetch.bind(window);

    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      let urlString = "";
      if (typeof input === "string") {
        urlString = input;
      } else if (input instanceof URL) {
        urlString = input.toString();
      } else if (input instanceof Request) {
        urlString = input.url;
      }

      const backendBase = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "";
      const chatbotBase = process.env.NEXT_PUBLIC_BACKEND_CHATBOT_BASE_URL || "";

      const isBackendReq =
        urlString.startsWith("/") ||
        (backendBase && urlString.startsWith(backendBase)) ||
        (chatbotBase && urlString.startsWith(chatbotBase)) ||
        urlString.includes("ngrok");

      if (isBackendReq && !(input instanceof Request) && init) {
        if (typeof init.headers === "object" && init.headers !== null && !Array.isArray(init.headers)) {
          if (!("ngrok-skip-browser-warning" in init.headers)) {
            (init.headers as Record<string, string>)["ngrok-skip-browser-warning"] = "1";
          }
        }
      }

      return originalFetch(input, init).then((response) => {
        if (isBackendReq && response.status === 429) {
          reportRateLimit(response);
        }
        return response;
      });
    };

    patchedWindow.__ngrokFetchPatched = true;
  }, []);

  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [pathName]);

  useEffect(() => {
    if (!isChatbotRoute) {
      setIsChatbotRightBarOpen(false);
      return;
    }

    const handleChatbotRightBarToggle = (event: Event) => {
      const customEvent = event as ChatbotRightBarToggleEvent;
      setIsChatbotRightBarOpen(Boolean(customEvent.detail?.isOpen));
    };

    window.addEventListener(
      "chatbot-rightbar-toggle",
      handleChatbotRightBarToggle as EventListener,
    );

    return () => {
      window.removeEventListener(
        "chatbot-rightbar-toggle",
        handleChatbotRightBarToggle as EventListener,
      );
    };
  }, [isChatbotRoute]);

  useEffect(() => {
    const verifyTokenAndProtectRoutes = async () => {
      const token = CookieManager("get", "access-token");

      const isProtectedPath = protectedRoutes.some(
        (route) => pathName === route || pathName.startsWith(route + "/"),
      );
      const isPublicPath = publicRoutes.some(
        (route) => pathName === route || pathName.startsWith(route + "/"),
      );
      const isProgrammaticPath = programmaticOnlyRoutes.some(
        (route) => pathName === route || pathName.startsWith(route + "/"),
      );

      // Programmatic routes
      if (isProgrammaticPath) {
        setShowSidebar(false);
        setShowRightSidebar(false);
        setIsMobileSidebarOpen(false);
        if (
          pathName.startsWith("/session/verify-code") ||
          pathName.startsWith("/sessions/verify")
        ) {
          const codeToken = CookieManager("get", "verify-token");
          if (!codeToken) {
            router.replace(
              pathName.startsWith("/sessions/")
                ? "/sessions?form=signup"
                : "/session",
            );
            return;
          }
        }
        if (
          pathName.startsWith("/session/register-business") ||
          pathName.startsWith("/sessions/register")
        ) {
          const codeToken = CookieManager("get", "register-token");
          if (!codeToken) {
            router.replace(
              pathName.startsWith("/sessions/")
                ? "/sessions?form=signin"
                : "/session",
            );
            return;
          }
        }
        setIsLoading(false);
        return;
      }

      // Public routes
      if (isPublicPath) {
        setShowSidebar(false);
        setShowRightSidebar(false);
        setIsMobileSidebarOpen(false);
        if (typeof token === "string") {
          try {
            await jwtVerify(token, access_secret);
            const verifyToken = CookieManager("get", "verify-token");
            const registerToken = CookieManager("get", "register-token");
            const businessId = CookieManager("get", "business-id");
            const businessName = CookieManager("get", "business-name");

            if (verifyToken) {
              router.replace("/sessions/verify");
              return;
            }

            if (registerToken && (!businessId || !businessName)) {
              router.replace("/sessions/register");
              return;
            }

            const userRole = String(
              CookieManager("get", "primary_role") || CookieManager("get", "role") || ""
            ).toLowerCase();
            if (userRole === "client") {
              router.replace("/projects");
              return;
            }

            router.replace("/dashboard");
            return;
          } catch {
            // Invalid token, stay on public page
          }
        }
        setIsLoading(false);
        return;
      }

      // Protected routes
      if (isProtectedPath) {
        const registerToken = CookieManager("get", "register-token");

        if (registerToken) {
          router.replace("/sessions/register");
          return;
        }

        const userRole = String(
          CookieManager("get", "primary_role") || CookieManager("get", "role") || ""
        ).toLowerCase();
        const allowedClientRoutes = ["/projects", "/feedback", "/client", "/cloud", "/task", "/meetings"];
        const isAllowedClientRoute = allowedClientRoutes.some(
          (route) => pathName === route || pathName.startsWith(route + "/")
        );

        if (userRole === "client" && !isAllowedClientRoute) {
          router.replace("/projects");
          return;
        }

        if (!pathName.startsWith("/task") && !pathName.startsWith("/projects/")) {
          CookieManager("delete", "client-name");
          CookieManager("delete", "project-name");
          CookieManager("delete", "project-id");
        }

        if (typeof token !== "string") {
          router.replace("/session");
          return;
        }
        try {
          await jwtVerify(token, access_secret);

          if (pathName.startsWith("/task")) {
            setShowRightSidebar(true);
          } else {
            setShowRightSidebar(false);
          }
          setShowSidebar(true);
          setIsLoading(false);
        } catch {
          document.cookie =
            "access-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;";
          setShowSidebar(false);
          router.replace("/session");
        }
      } else {
        setShowSidebar(false);
        setIsLoading(false);
      }
    };

    verifyTokenAndProtectRoutes();
  }, [pathName, router]);

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <div className="flex h-screen flex-col overflow-hidden">
          {/* Navbar (always on top) */}
          {showSidebar && (
            <div className="border-b border-v2-neutral-400/70 bg-v2-neutral-500">
              <Navbar />
            </div>
          )}

          <div className="flex flex-1 min-h-0">
            {showSidebar && (
              <>
                {!isMobileSidebarOpen &&
                  !(isChatbotRoute && isChatbotRightBarOpen) && (
                  <button
                    type="button"
                    aria-label="Open sidebar"
                    onClick={() => setIsMobileSidebarOpen(true)}
                    className="fixed left-4 top-20 z-50 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-v2-neutral-400 bg-v2-neutral-500 text-v2-neutral-100 shadow-lg transition-colors hover:bg-v2-neutral-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-v2-neutral-300/25 md:hidden"
                  >
                    <Menu size={18} />
                  </button>
                )}

                {isMobileSidebarOpen && (
                  <div className="fixed inset-0 z-40 bg-v2-neutral-500/65 backdrop-blur-sm md:hidden">
                    <button
                      type="button"
                      aria-label="Close sidebar overlay"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="h-full w-full"
                    />
                  </div>
                )}

                <div
                  className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform duration-300 md:hidden ${
                    isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
                  }`}
                >
                  <div className="flex h-full flex-col border-r border-v2-neutral-500 bg-v2-neutral-600 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-v2-neutral-500 px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-v2-neutral-100 shadow-sm">
                          <Image
                            src={Logo}
                            alt="SynergiSuite"
                            width={28}
                            height={28}
                            className="h-6 w-6 object-contain"
                            priority
                          />
                        </div>
                        <span className="text-base font-semibold tracking-[-0.02em] text-v2-neutral-100">
                          SynergiSuite
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Close sidebar"
                        onClick={() => setIsMobileSidebarOpen(false)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-v2-neutral-500 text-v2-neutral-300 transition-colors hover:bg-v2-neutral-500 hover:text-v2-neutral-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-v2-neutral-300/25"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <Sidebar
                      className="h-full border-r-0"
                      onNavigate={() => setIsMobileSidebarOpen(false)}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Sidebar (left) */}
            {showSidebar && (
              <aside className="hidden w-64 border-r border-v2-neutral-500 bg-v2-neutral-600 md:block">
                <Sidebar className="h-full" />
              </aside>
            )}

            {/* Main content (right) */}
            <main
              className={`flex-1 min-h-0 ${
                showSidebar
                  ? usesV2WorkspaceSurface
                    ? "bg-v2-neutral-600 p-4 sm:p-6 lg:p-8"
                    : "bg-[#030114] p-6 lg:p-8"
                  : ""
              } ${
                isChatbotRoute || isCollabRoute ? "overflow-hidden" : "overflow-y-auto"
              }`}
            >
              {isLoading ? (
                <LoaderCustom />
              ) : showSidebar ? (
                <RealtimeProvider>{children}</RealtimeProvider>
              ) : (
                children
              )}
            </main>
            
            
            {showRightSidebar && (
              <aside className="w-80 border-l border-gray-200 bg-white min-h-full">
                <RightSidebar />
              </aside>
            )}
            
            <RateLimitNotice />
            <Toaster />
          </div>
        </div>
      </body>
    </html>
  );
}

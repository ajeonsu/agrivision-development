"use client";

import { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/components/ui/Toast";

export function Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        const savedFontSize = localStorage.getItem("agrivision-font-size");
        if (savedFontSize === "large") {
            document.documentElement.classList.add("font-size-large");
        } else {
            document.documentElement.classList.remove("font-size-large");
        }
    }, []);

    return (
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
    );
}
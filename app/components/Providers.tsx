"use client";

import { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { AppProvider } from "@/app/lib/store";
import { UploadProvider } from "@/app/lib/store/upload-context";
import { ToastContainer } from "@/app/components/modals";
import { UploadProgressBar } from "@/app/components/shared/UploadProgressBar";

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <SessionProvider>
      <AppProvider>
        <UploadProvider>
          {children}
          <ToastContainer />
          <UploadProgressBar />
        </UploadProvider>
      </AppProvider>
    </SessionProvider>
  );
}

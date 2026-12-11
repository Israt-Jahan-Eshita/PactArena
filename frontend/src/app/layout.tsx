'use client';

import React, { useState } from 'react';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { VaultProvider } from '@/context/VaultContext';
import CursorGridBackground from '@/components/CursorGridBackground';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import Navbar from '@/components/Navbar';
import AuthGuard from '@/components/AuthGuard';
import FloatingBottomDock from '@/components/FloatingBottomDock';
import DocumentPopupVault from '@/components/DocumentPopupVault';
import McpTelemetryDrawer from '@/components/McpTelemetryDrawer';
import GuidedSiteTour from '@/components/GuidedSiteTour';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mcpDrawerOpen, setMcpDrawerOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <title>PactArena -- Neuro-Symbolic Contract Risk &amp; Negotiation War-Room</title>
        <meta
          name="description"
          content="Pre-Signature Operational &amp; Financial Risk Simulation Tool for Software Exporters, Freelancers &amp; NRB Investors."
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased relative selection:bg-rose-500 selection:text-white" suppressHydrationWarning>
        <ThemeProvider>
          <VaultProvider>
            <AuthProvider>
              {/* Interactive Cursor Grid Background */}
              <CursorGridBackground />

              {/* Persistent Ethical Disclaimer Banner */}
              <DisclaimerBanner />

              {/* Top Navigation Bar with MCP Drawer & Site Tour Trigger */}
              <Navbar
                onOpenMcp={() => setMcpDrawerOpen(true)}
                onOpenTour={() => setTourOpen(true)}
              />

              {/* Main Viewport with Route Authentication Guard */}
              <main className="flex-1 w-full relative">
                <AuthGuard>{children}</AuthGuard>
              </main>

              {/* Scroll-Lifting Floating Bottom Dock */}
              <FloatingBottomDock
                onOpenMcp={() => setMcpDrawerOpen(true)}
              />

              {/* Universal Per-Document Pop-Up Evidence File */}
              <DocumentPopupVault />

              {/* Live MCP Plugin Telemetry Drawer */}
              <McpTelemetryDrawer
                isOpen={mcpDrawerOpen}
                onClose={() => setMcpDrawerOpen(false)}
              />

              {/* Interactive First-Time & Replayable Guided Site Tour */}
              <GuidedSiteTour
                isOpen={tourOpen}
                onOpen={() => setTourOpen(true)}
                onClose={() => setTourOpen(false)}
              />
            </AuthProvider>
          </VaultProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

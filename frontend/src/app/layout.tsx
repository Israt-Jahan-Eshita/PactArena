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
import HackathonComplianceModal from '@/components/HackathonComplianceModal';
import McpTelemetryDrawer from '@/components/McpTelemetryDrawer';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [complianceModalOpen, setComplianceModalOpen] = useState(false);
  const [mcpDrawerOpen, setMcpDrawerOpen] = useState(false);

  return (
    <html lang="en" data-theme="dark">
      <head>
        <title>PactArena -- Neuro-Symbolic Contract Risk &amp; Negotiation War-Room</title>
        <meta
          name="description"
          content="Pre-Signature Operational &amp; Financial Risk Simulation Tool for Software Exporters, Freelancers &amp; NRB Investors."
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased relative selection:bg-rose-500 selection:text-white">
        <ThemeProvider>
          <VaultProvider>
            <AuthProvider>
              {/* Interactive Cursor Grid Background */}
              <CursorGridBackground />

              {/* Persistent Ethical Disclaimer Banner */}
              <DisclaimerBanner />

              {/* Top Navigation Bar with MCP Drawer & Compliance Modal Triggers */}
              <Navbar
                onOpenCompliance={() => setComplianceModalOpen(true)}
                onOpenMcp={() => setMcpDrawerOpen(true)}
              />

              {/* Main Viewport with Route Authentication Guard */}
              <main className="flex-1 w-full relative">
                <AuthGuard>{children}</AuthGuard>
              </main>

              {/* Scroll-Lifting Floating Bottom Dock */}
              <FloatingBottomDock
                onOpenCompliance={() => setComplianceModalOpen(true)}
                onOpenMcp={() => setMcpDrawerOpen(true)}
              />

              {/* Universal Per-Document Pop-Up Evidence File */}
              <DocumentPopupVault />

              {/* Hackathon 8/8 Compliance Modal */}
              <HackathonComplianceModal
                isOpen={complianceModalOpen}
                onClose={() => setComplianceModalOpen(false)}
              />

              {/* Live MCP Plugin Telemetry Drawer */}
              <McpTelemetryDrawer
                isOpen={mcpDrawerOpen}
                onClose={() => setMcpDrawerOpen(false)}
              />
            </AuthProvider>
          </VaultProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

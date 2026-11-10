'use client';

import React, { useState } from 'react';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import Navbar from '@/components/Navbar';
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
    <html lang="en" className="dark">
      <head>
        <title>PactArena AI — Neuro-Symbolic Contract Risk & Negotiation War-Room</title>
        <meta name="description" content="Pre-Signature Operational & Financial Risk Simulation Tool for Software Exporters, Freelancers & NRB Investors." />
      </head>
      <body className="bg-slate-950 text-slate-100 min-h-screen flex flex-col antialiased selection:bg-indigo-500 selection:text-white">
        <AuthProvider>
          {/* Step 2 Persistent Ethical Disclaimer Banner */}
          <DisclaimerBanner />

          {/* Top Navigation Bar with 1-Click Judge Role Switcher */}
          <Navbar
            onOpenComplianceModal={() => setComplianceModalOpen(true)}
            onOpenMcpDrawer={() => setMcpDrawerOpen(true)}
          />

          {/* Main Viewport */}
          <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-8">
            {children}
          </main>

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
      </body>
    </html>
  );
}


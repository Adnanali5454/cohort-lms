"use client";

import { OrganizationSettings } from "@/app/components/settings";
import { useAppStore } from "@/app/lib/store";

export default function SettingsPage() {
  const {
    currentOrganization,
    featureFlags,
    integrations,
    updateOrganization,
    toggleFeature,
    connectIntegration,
    disconnectIntegration,
    showToast,
  } = useAppStore();

  // Transform feature flags to match component format
  const formattedFeatureFlags = featureFlags.map((f) => ({
    id: f.id,
    name: f.name,
    description: f.description,
    enabled: f.enabled,
    category: f.category,
  }));

  // Transform integrations to match component format
  const formattedIntegrations = integrations.map((i) => ({
    id: i.id,
    name: i.name,
    type: i.type,
    description: i.description,
    iconUrl: `/icons/${i.name.toLowerCase().replace(/\s+/g, "-")}.svg`,
    status: i.status,
    connectedAt: i.connectedAt,
    connectedBy: i.status === "connected" ? "Admin" : null,
    config: i.accountEmail ? { accountEmail: i.accountEmail } : null,
  }));

  // Static billing data (would come from API in real app)
  const billing = {
    plan: "Professional" as const,
    status: "active" as const,
    learnerLimit: 100,
    currentLearners: 48,
    mentorLimit: 5,
    currentMentors: 2,
    billingCycle: "monthly" as const,
    nextBillingDate: "2024-03-01",
    monthlyPrice: 299,
    currency: "USD",
  };

  // Certificate template (would come from API in real app)
  const certificateTemplate = {
    enabled: true,
    title: "Certificate of Completion",
    subtitle: "This is to certify that",
    bodyTemplate:
      "{learnerName} has successfully completed the {courseName} program at {organizationName}.",
    signatureName: "Kavitha Rao",
    signatureTitle: "Director of Learning",
    showCompletionDate: true,
    showCertificateId: true,
    backgroundColor: "#ffffff",
    textColor: "#18181b",
    accentColor: "#18181b",
    borderStyle: "classic" as const,
  };

  const handleUploadLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const logoUrl = e.target?.result as string;
      updateOrganization({ logoUrl });
      showToast({ type: "success", title: "Logo Updated", message: "Your logo has been uploaded." });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    updateOrganization({ logoUrl: null });
    showToast({ type: "success", title: "Logo Removed", message: "Your logo has been removed." });
  };

  const handleUpdateColors = (primaryColor: string, secondaryColor: string) => {
    updateOrganization({ primaryColor, secondaryColor });
    showToast({ type: "success", title: "Colors Updated", message: "Brand colors have been updated." });
  };

  const handleUpdateDomain = (domain: string | null) => {
    updateOrganization({ customDomain: domain });
    showToast({
      type: "success",
      title: domain ? "Domain Updated" : "Domain Removed",
      message: domain ? `Custom domain set to ${domain}` : "Custom domain has been removed.",
    });
  };

  const handlePreviewCertificate = () => {
    showToast({ type: "info", title: "Preview", message: "Certificate preview will open in a new window." });
  };

  const handleConnectIntegration = (integrationId: string) => {
    const integration = integrations.find((i) => i.id === integrationId);
    if (integration) {
      // Simulate OAuth connection
      connectIntegration(integrationId, "admin@acme.example.com");
      showToast({
        type: "success",
        title: "Connected",
        message: `${integration.name} has been connected.`,
      });
    }
  };

  const handleDisconnectIntegration = (integrationId: string) => {
    const integration = integrations.find((i) => i.id === integrationId);
    if (integration) {
      disconnectIntegration(integrationId);
      showToast({
        type: "success",
        title: "Disconnected",
        message: `${integration.name} has been disconnected.`,
      });
    }
  };

  const handleToggleFeature = (featureId: string, enabled: boolean) => {
    toggleFeature(featureId, enabled);
    const feature = featureFlags.find((f) => f.id === featureId);
    showToast({
      type: "success",
      title: enabled ? "Feature Enabled" : "Feature Disabled",
      message: `${feature?.name || "Feature"} has been ${enabled ? "enabled" : "disabled"}.`,
    });
  };

  const handleUpgradePlan = () => {
    showToast({ type: "info", title: "Upgrade", message: "Upgrade flow would open here." });
  };

  const handleManageBilling = () => {
    showToast({ type: "info", title: "Billing", message: "Billing portal would open here." });
  };

  return (
    <OrganizationSettings
      organization={{
        id: currentOrganization?.id || "",
        name: currentOrganization?.name || "",
        slug: currentOrganization?.slug || "",
        createdAt: currentOrganization?.createdAt || "",
      }}
      branding={{
        logoUrl: currentOrganization?.logoUrl || null,
        logoAlt: currentOrganization?.name || "Organization",
        primaryColor: currentOrganization?.primaryColor || "#18181b",
        secondaryColor: currentOrganization?.secondaryColor || "#71717a",
        customDomain: currentOrganization?.customDomain || null,
        faviconUrl: null,
      }}
      certificateTemplate={certificateTemplate}
      integrations={formattedIntegrations}
      featureFlags={formattedFeatureFlags}
      billing={billing}
      onUploadLogo={handleUploadLogo}
      onRemoveLogo={handleRemoveLogo}
      onUpdateColors={handleUpdateColors}
      onUpdateDomain={handleUpdateDomain}
      onPreviewCertificate={handlePreviewCertificate}
      onConnectIntegration={handleConnectIntegration}
      onDisconnectIntegration={handleDisconnectIntegration}
      onToggleFeature={handleToggleFeature}
      onUpgradePlan={handleUpgradePlan}
      onManageBilling={handleManageBilling}
    />
  );
}

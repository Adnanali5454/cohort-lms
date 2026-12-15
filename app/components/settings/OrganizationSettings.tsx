"use client";

import {
  Upload,
  Palette,
  Award,
  Plug,
  ToggleLeft,
  CreditCard,
  Check,
  Globe,
} from "lucide-react";
import type {
  OrganizationSettingsProps,
  Integration,
  FeatureFlag,
} from "./types";

// =============================================================================
// Sub-components
// =============================================================================

function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-900">
      <div className="border-b border-stone-200 p-6 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
            <Icon className="h-5 w-5 text-stone-600 dark:text-stone-400" />
          </div>
          <div>
            <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">
              {title}
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {description}
            </p>
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function IntegrationCard({
  integration,
  onConnect,
  onDisconnect,
}: {
  integration: Integration;
  onConnect?: () => void;
  onDisconnect?: () => void;
}) {
  const isConnected = integration.status === "connected";

  return (
    <div className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-800">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
          <span className="text-xl font-bold text-stone-600 dark:text-stone-400">
            {integration.name.charAt(0)}
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium text-neutral-900 dark:text-neutral-100">
              {integration.name}
            </p>
            {isConnected && (
              <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                <Check className="h-3 w-3" />
                Connected
              </span>
            )}
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {integration.description}
          </p>
          {isConnected && integration.config?.accountEmail && (
            <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
              {integration.config.accountEmail}
            </p>
          )}
        </div>
      </div>
      {isConnected ? (
        <button
          onClick={onDisconnect}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          Disconnect
        </button>
      ) : (
        <button
          onClick={onConnect}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Connect
        </button>
      )}
    </div>
  );
}

function FeatureToggle({
  feature,
  onToggle,
}: {
  feature: FeatureFlag;
  onToggle?: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-stone-200 p-4 dark:border-stone-800">
      <div>
        <p className="font-medium text-neutral-900 dark:text-neutral-100">
          {feature.name}
        </p>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {feature.description}
        </p>
      </div>
      <button
        onClick={() => onToggle?.(!feature.enabled)}
        className={`relative h-6 w-11 rounded-full transition-colors ${
          feature.enabled
            ? "bg-neutral-900 dark:bg-neutral-100"
            : "bg-stone-200 dark:bg-stone-700"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-stone-50 shadow-sm transition-transform dark:bg-neutral-900 ${
            feature.enabled ? "left-5" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function OrganizationSettings({
  organization,
  branding,
  certificateTemplate,
  integrations,
  featureFlags,
  billing,
  onUploadLogo,
  onRemoveLogo,
  onUpdateColors,
  onUpdateDomain,
  onPreviewCertificate,
  onConnectIntegration,
  onDisconnectIntegration,
  onToggleFeature,
  onUpgradePlan,
  onManageBilling,
}: OrganizationSettingsProps) {
  const moduleFeatures = featureFlags.filter((f) => f.category === "modules");
  const feedbackFeatures = featureFlags.filter((f) => f.category === "feedback");

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            Organization Settings
          </h1>
          <p className="mt-1 text-stone-500 dark:text-stone-400">
            Configure {organization.name}&apos;s branding, integrations, and
            features
          </p>
        </div>

        <div className="space-y-6">
          {/* Branding */}
          <SettingsSection
            title="Branding"
            description="Customize your organization's visual identity"
            icon={Palette}
          >
            <div className="space-y-6">
              {/* Logo Upload */}
              <div>
                <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Organization Logo
                </label>
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 dark:border-stone-700 dark:bg-stone-800">
                    {branding.logoUrl ? (
                      <img
                        src={branding.logoUrl}
                        alt={branding.logoAlt}
                        className="h-16 w-16 rounded object-contain"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-stone-400">
                        {organization.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        const input = document.createElement("input");
                        input.type = "file";
                        input.accept = "image/*";
                        input.onchange = (e) => {
                          const file = (e.target as HTMLInputElement)
                            .files?.[0];
                          if (file) onUploadLogo?.(file);
                        };
                        input.click();
                      }}
                      className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                    >
                      <Upload className="h-4 w-4" />
                      Upload Logo
                    </button>
                    {branding.logoUrl && (
                      <button
                        onClick={() => onRemoveLogo?.()}
                        className="mt-2 text-sm text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Colors */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    Primary Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={branding.primaryColor}
                      onChange={(e) =>
                        onUpdateColors?.(e.target.value, branding.secondaryColor)
                      }
                      className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                    />
                    <input
                      type="text"
                      value={branding.primaryColor}
                      onChange={(e) =>
                        onUpdateColors?.(e.target.value, branding.secondaryColor)
                      }
                      className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-neutral-900 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    Secondary Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={branding.secondaryColor}
                      onChange={(e) =>
                        onUpdateColors?.(branding.primaryColor, e.target.value)
                      }
                      className="h-10 w-10 cursor-pointer rounded border border-stone-200 dark:border-stone-700"
                    />
                    <input
                      type="text"
                      value={branding.secondaryColor}
                      onChange={(e) =>
                        onUpdateColors?.(branding.primaryColor, e.target.value)
                      }
                      className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-neutral-900 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100"
                    />
                  </div>
                </div>
              </div>

              {/* Custom Domain */}
              <div>
                <label className="mb-2 block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Custom Domain
                </label>
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-stone-400" />
                  <input
                    type="text"
                    placeholder="learn.yourcompany.com"
                    value={branding.customDomain || ""}
                    onChange={(e) => onUpdateDomain?.(e.target.value || null)}
                    className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-neutral-900 placeholder-stone-500 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100 dark:placeholder-stone-400"
                  />
                </div>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  Point your domain&apos;s CNAME record to learn.example.com
                </p>
              </div>
            </div>
          </SettingsSection>

          {/* Certificates */}
          <SettingsSection
            title="Certificates"
            description="Customize the completion certificates for your learners"
            icon={Award}
          >
            <div className="space-y-4">
              {/* Certificate Preview */}
              <div className="aspect-[1.4/1] overflow-hidden rounded-lg border border-stone-200 dark:border-stone-800">
                <div
                  className="flex h-full flex-col items-center justify-center p-8"
                  style={{
                    backgroundColor: certificateTemplate.backgroundColor,
                    color: certificateTemplate.textColor,
                  }}
                >
                  <p
                    className="text-3xl font-bold"
                    style={{ color: certificateTemplate.accentColor }}
                  >
                    {certificateTemplate.title}
                  </p>
                  <p className="mt-4 text-lg">{certificateTemplate.subtitle}</p>
                  <p className="mt-2 text-xl font-semibold">
                    Sample Learner Name
                  </p>
                  <p className="mt-6 max-w-md text-center text-sm">
                    {certificateTemplate.bodyTemplate
                      .replace("{learnerName}", "Sample Learner Name")
                      .replace("{courseName}", "Sample Course")
                      .replace("{organizationName}", organization.name)}
                  </p>
                  <div className="mt-8">
                    <p className="font-medium">
                      {certificateTemplate.signatureName}
                    </p>
                    <p className="text-sm">
                      {certificateTemplate.signatureTitle}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onPreviewCertificate?.()}
                className="w-full rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Customize Template
              </button>
            </div>
          </SettingsSection>

          {/* Integrations */}
          <SettingsSection
            title="Integrations"
            description="Connect external services for live sessions and storage"
            icon={Plug}
          >
            <div className="space-y-4">
              {integrations.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  onConnect={() => onConnectIntegration?.(integration.id)}
                  onDisconnect={() => onDisconnectIntegration?.(integration.id)}
                />
              ))}
            </div>
          </SettingsSection>

          {/* Features */}
          <SettingsSection
            title="Features"
            description="Enable or disable optional features for your organization"
            icon={ToggleLeft}
          >
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-sm font-medium text-stone-500 dark:text-stone-400">
                  Modules
                </h3>
                <div className="space-y-3">
                  {moduleFeatures.map((feature) => (
                    <FeatureToggle
                      key={feature.id}
                      feature={feature}
                      onToggle={(enabled) =>
                        onToggleFeature?.(feature.id, enabled)
                      }
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-medium text-stone-500 dark:text-stone-400">
                  Feedback
                </h3>
                <div className="space-y-3">
                  {feedbackFeatures.map((feature) => (
                    <FeatureToggle
                      key={feature.id}
                      feature={feature}
                      onToggle={(enabled) =>
                        onToggleFeature?.(feature.id, enabled)
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </SettingsSection>

          {/* Billing */}
          <SettingsSection
            title="Billing"
            description="Manage your subscription and billing information"
            icon={CreditCard}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {billing.plan}
                  </span>
                  <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
                    {billing.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  ${billing.monthlyPrice}/
                  {billing.billingCycle === "monthly" ? "mo" : "yr"}
                </p>
                <div className="mt-3 text-sm text-stone-500 dark:text-stone-400">
                  <p>
                    Learners: {billing.currentLearners}/{billing.learnerLimit}
                  </p>
                  <p>
                    Mentors: {billing.currentMentors}/{billing.mentorLimit}
                  </p>
                  <p>
                    Next billing:{" "}
                    {new Date(billing.nextBillingDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => onUpgradePlan?.()}
                  className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  Upgrade Plan
                </button>
                <button
                  onClick={() => onManageBilling?.()}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Manage Billing
                </button>
              </div>
            </div>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}

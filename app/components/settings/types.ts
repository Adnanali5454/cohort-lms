// =============================================================================
// Data Types
// =============================================================================

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface Branding {
  logoUrl: string | null;
  logoAlt: string;
  primaryColor: string;
  secondaryColor: string;
  customDomain: string | null;
  faviconUrl: string | null;
}

export interface CertificateTemplate {
  enabled: boolean;
  title: string;
  subtitle: string;
  bodyTemplate: string;
  signatureName: string;
  signatureTitle: string;
  showCompletionDate: boolean;
  showCertificateId: boolean;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  borderStyle: "none" | "simple" | "classic" | "modern";
}

export interface IntegrationConfig {
  accountEmail?: string;
  workspaceId?: string;
  channelId?: string;
}

export interface Integration {
  id: string;
  name: string;
  type: "video_conferencing" | "storage" | "communication" | "email";
  description: string;
  iconUrl: string;
  status: "connected" | "disconnected" | "error";
  connectedAt: string | null;
  connectedBy: string | null;
  config: IntegrationConfig | null;
}

export interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: "modules" | "feedback" | "integrations" | "advanced";
}

export interface Billing {
  plan: "Starter" | "Professional" | "Enterprise";
  status: "active" | "past_due" | "cancelled";
  learnerLimit: number;
  currentLearners: number;
  mentorLimit: number;
  currentMentors: number;
  billingCycle: "monthly" | "yearly";
  nextBillingDate: string;
  monthlyPrice: number;
  currency: string;
}

// =============================================================================
// Component Props
// =============================================================================

export interface OrganizationSettingsProps {
  organization: Organization;
  branding: Branding;
  certificateTemplate: CertificateTemplate;
  integrations: Integration[];
  featureFlags: FeatureFlag[];
  billing: Billing;
  onUploadLogo?: (file: File) => void;
  onRemoveLogo?: () => void;
  onUpdateColors?: (primaryColor: string, secondaryColor: string) => void;
  onUpdateDomain?: (domain: string | null) => void;
  onUpdateCertificateTemplate?: (
    template: Partial<CertificateTemplate>
  ) => void;
  onPreviewCertificate?: () => void;
  onConnectIntegration?: (integrationId: string) => void;
  onDisconnectIntegration?: (integrationId: string) => void;
  onUpdateIntegrationConfig?: (
    integrationId: string,
    config: IntegrationConfig
  ) => void;
  onToggleFeature?: (featureId: string, enabled: boolean) => void;
  onUpgradePlan?: () => void;
  onManageBilling?: () => void;
}

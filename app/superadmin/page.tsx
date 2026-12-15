import {
  Building2,
  Users,
  BookOpen,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import prisma from "@/app/lib/prisma";

async function getPlatformStats() {
  const [
    organizationCount,
    userCount,
    courseCount,
    cohortCount,
    activeUsers,
    recentOrganizations,
  ] = await Promise.all([
    prisma.organization.count(),
    prisma.user.count(),
    prisma.course.count(),
    prisma.cohort.count(),
    prisma.user.count({ where: { status: "active" } }),
    prisma.organization.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { users: true, courses: true },
        },
      },
    }),
  ]);

  return {
    organizationCount,
    userCount,
    courseCount,
    cohortCount,
    activeUsers,
    recentOrganizations,
  };
}

export default async function SuperAdminDashboard() {
  const stats = await getPlatformStats();

  const statCards = [
    {
      label: "Organizations",
      value: stats.organizationCount,
      icon: Building2,
      color: "bg-blue-500",
      change: "+2 this month",
    },
    {
      label: "Total Users",
      value: stats.userCount,
      icon: Users,
      color: "bg-green-500",
      change: `${stats.activeUsers} active`,
    },
    {
      label: "Courses",
      value: stats.courseCount,
      icon: BookOpen,
      color: "bg-purple-500",
      change: "Across all orgs",
    },
    {
      label: "Active Cohorts",
      value: stats.cohortCount,
      icon: TrendingUp,
      color: "bg-orange-500",
      change: "Running now",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Platform Overview
        </h1>
        <p className="text-stone-600 dark:text-stone-400">
          Monitor and manage all organizations on the LMS platform
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.color}`}
                >
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <span className="text-3xl font-bold text-stone-900 dark:text-white">
                  {stat.value}
                </span>
              </div>
              <p className="mt-4 text-sm font-medium text-stone-900 dark:text-white">
                {stat.label}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {stat.change}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Organizations */}
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between border-b border-stone-200 p-4 dark:border-stone-800">
            <h2 className="font-semibold text-stone-900 dark:text-white">
              Recent Organizations
            </h2>
            <a
              href="/superadmin/organizations"
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <div className="divide-y divide-stone-200 dark:divide-stone-800">
            {stats.recentOrganizations.map((org) => (
              <div
                key={org.id}
                className="flex items-center justify-between p-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg"
                    style={{ backgroundColor: org.primaryColor }}
                  >
                    <Building2 className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-stone-900 dark:text-white">
                      {org.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {org.slug}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-stone-900 dark:text-white">
                    {org._count.users} users
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {org._count.courses} courses
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Platform Health */}
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="border-b border-stone-200 p-4 dark:border-stone-800">
            <h2 className="font-semibold text-stone-900 dark:text-white">
              Platform Health
            </h2>
          </div>
          <div className="p-4 space-y-4">
            <HealthItem
              label="Database"
              status="healthy"
              description="PostgreSQL running normally"
            />
            <HealthItem
              label="Authentication"
              status="healthy"
              description="NextAuth.js active"
            />
            <HealthItem
              label="Email Service"
              status="warning"
              description="SendGrid not configured"
            />
            <HealthItem
              label="File Storage"
              status="healthy"
              description="Local storage active"
            />
            <HealthItem
              label="Scheduled Jobs"
              status="pending"
              description="No jobs configured"
            />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
        <h2 className="mb-4 font-semibold text-stone-900 dark:text-white">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <QuickActionButton
            href="/superadmin/organizations/new"
            label="Create Organization"
          />
          <QuickActionButton
            href="/superadmin/users"
            label="Manage Users"
          />
          <QuickActionButton
            href="/superadmin/settings"
            label="Platform Settings"
          />
          <QuickActionButton
            href="/superadmin/security"
            label="Security Audit"
          />
        </div>
      </div>
    </div>
  );
}

function HealthItem({
  label,
  status,
  description,
}: {
  label: string;
  status: "healthy" | "warning" | "error" | "pending";
  description: string;
}) {
  const statusConfig = {
    healthy: {
      icon: CheckCircle,
      color: "text-green-500",
      bg: "bg-green-50 dark:bg-green-900/20",
    },
    warning: {
      icon: AlertTriangle,
      color: "text-yellow-500",
      bg: "bg-yellow-50 dark:bg-yellow-900/20",
    },
    error: {
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-50 dark:bg-red-900/20",
    },
    pending: {
      icon: Clock,
      color: "text-stone-500",
      bg: "bg-stone-50 dark:bg-stone-800",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={`flex items-center justify-between rounded-lg p-3 ${config.bg}`}>
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${config.color}`} />
        <div>
          <p className="font-medium text-stone-900 dark:text-white">{label}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {description}
          </p>
        </div>
      </div>
      <span
        className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${config.color}`}
      >
        {status}
      </span>
    </div>
  );
}

function QuickActionButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
    >
      {label}
    </a>
  );
}

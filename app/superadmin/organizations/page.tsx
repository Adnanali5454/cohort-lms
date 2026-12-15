"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  Users,
  BookOpen,
  MoreVertical,
  Edit2,
  Ban,
  CheckCircle,
} from "lucide-react";

interface Organization {
  id: string;
  name: string;
  slug: string;
  status: string;
  logoUrl: string | null;
  userCount: number;
  courseCount: number;
  cohortCount: number;
  createdAt: string;
}

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    fetchOrganizations();
  }, [searchQuery, statusFilter, pagination.page]);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });
      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/superadmin/organizations?${params}`);
      const data = await res.json();
      setOrganizations(data.data);
      setPagination((prev) => ({
        ...prev,
        total: data.pagination.total,
        totalPages: data.pagination.totalPages,
      }));
    } catch (error) {
      console.error("Failed to fetch organizations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async (id: string) => {
    if (!confirm("Are you sure you want to suspend this organization?")) return;

    try {
      await fetch(`/api/superadmin/organizations/${id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Suspended by super admin" }),
      });
      fetchOrganizations();
    } catch (error) {
      console.error("Failed to suspend organization:", error);
    }
    setActiveMenu(null);
  };

  const handleActivate = async (id: string) => {
    try {
      await fetch(`/api/superadmin/organizations/${id}/activate`, {
        method: "POST",
      });
      fetchOrganizations();
    } catch (error) {
      console.error("Failed to activate organization:", error);
    }
    setActiveMenu(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "suspended":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      case "trial":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
            Organizations
          </h1>
          <p className="text-stone-500 dark:text-stone-400">
            Manage all organizations on the platform
          </p>
        </div>
        <Link
          href="/superadmin/organizations/new"
          className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-100"
        >
          <Plus className="h-4 w-4" />
          Create Organization
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            placeholder="Search organizations..."
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPagination((prev) => ({ ...prev, page: 1 }));
          }}
          className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-800"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="trial">Trial</option>
        </select>
      </div>

      {/* Organizations Table */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : organizations.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Building2 className="mx-auto h-12 w-12 text-stone-400" />
          <h3 className="mt-4 text-lg font-medium text-stone-900 dark:text-white">
            No organizations found
          </h3>
          <p className="mt-2 text-stone-500">
            {searchQuery || statusFilter
              ? "Try adjusting your filters"
              : "Create your first organization to get started"}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800">
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Organization
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Users
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Courses
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-stone-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr
                    key={org.id}
                    className="border-b border-stone-100 dark:border-stone-800"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                          <Building2 className="h-5 w-5 text-stone-500" />
                        </div>
                        <div>
                          <Link
                            href={`/superadmin/organizations/${org.id}`}
                            className="font-medium text-stone-900 hover:text-blue-600 dark:text-white"
                          >
                            {org.name}
                          </Link>
                          <p className="text-sm text-stone-500">{org.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-stone-600 dark:text-stone-400">
                        <Users className="h-4 w-4" />
                        {org.userCount}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-stone-600 dark:text-stone-400">
                        <BookOpen className="h-4 w-4" />
                        {org.courseCount}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${getStatusColor(org.status)}`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-500">
                      {new Date(org.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="relative">
                        <button
                          onClick={() =>
                            setActiveMenu(activeMenu === org.id ? null : org.id)
                          }
                          className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <MoreVertical className="h-5 w-5 text-stone-500" />
                        </button>
                        {activeMenu === org.id && (
                          <div className="absolute right-0 z-10 mt-1 w-48 rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-700 dark:bg-stone-800">
                            <Link
                              href={`/superadmin/organizations/${org.id}`}
                              className="flex items-center gap-2 px-4 py-2 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700"
                              onClick={() => setActiveMenu(null)}
                            >
                              <Edit2 className="h-4 w-4" />
                              View Details
                            </Link>
                            {org.status === "active" ? (
                              <button
                                onClick={() => handleSuspend(org.id)}
                                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                              >
                                <Ban className="h-4 w-4" />
                                Suspend
                              </button>
                            ) : (
                              <button
                                onClick={() => handleActivate(org.id)}
                                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                              >
                                <CheckCircle className="h-4 w-4" />
                                Activate
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            disabled={pagination.page === 1}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() =>
              setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
            }
            disabled={pagination.page === pagination.totalPages}
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-stone-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

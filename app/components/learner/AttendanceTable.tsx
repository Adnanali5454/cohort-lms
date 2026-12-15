"use client";

import {
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Video,
  AlertCircle,
} from "lucide-react";

interface AttendanceRecord {
  id: string;
  sessionId: string;
  sessionTitle: string;
  sessionDate: string;
  duration: number;
  type: string;
  status: "attended" | "absent" | "late" | "excused" | "pending";
  joinedAt: string | null;
  leftAt: string | null;
  attendancePercentage?: number;
}

interface AttendanceTableProps {
  records: AttendanceRecord[];
  summary?: {
    total: number;
    attended: number;
    absent: number;
    late: number;
    excused: number;
    percentage: number;
  };
  showSummary?: boolean;
  emptyMessage?: string;
}

export function AttendanceTable({
  records,
  summary,
  showSummary = true,
  emptyMessage = "No attendance records found.",
}: AttendanceTableProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "attended":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "absent":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "late":
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case "excused":
        return <AlertCircle className="h-5 w-5 text-blue-500" />;
      default:
        return <Clock className="h-5 w-5 text-stone-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      attended: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      absent: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
      late: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
      excused: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      pending: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-400",
    };
    return (
      <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status] || styles.pending}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {showSummary && summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-sm text-stone-500 dark:text-stone-400">Total Sessions</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-sm text-stone-500 dark:text-stone-400">Attended</p>
            <p className="mt-1 text-2xl font-bold text-green-600 dark:text-green-400">
              {summary.attended}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-sm text-stone-500 dark:text-stone-400">Absent</p>
            <p className="mt-1 text-2xl font-bold text-red-600 dark:text-red-400">
              {summary.absent}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-sm text-stone-500 dark:text-stone-400">Late</p>
            <p className="mt-1 text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {summary.late}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <p className="text-sm text-stone-500 dark:text-stone-400">Overall</p>
            <div className="mt-1 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {summary.percentage}%
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">attendance</p>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {records.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <table className="w-full">
              <thead className="border-b border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Session
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Joined At
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                          <Video className="h-5 w-5 text-stone-500" />
                        </div>
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            {record.sessionTitle}
                          </p>
                          <p className="text-sm text-stone-500 dark:text-stone-400">
                            {record.type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-neutral-900 dark:text-neutral-100">
                        {formatDate(record.sessionDate)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {record.duration} min
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      {record.joinedAt ? (
                        <p className="text-sm text-neutral-900 dark:text-neutral-100">
                          {formatTime(record.joinedAt)}
                        </p>
                      ) : (
                        <p className="text-sm text-stone-400">-</p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(record.status)}
                        {getStatusBadge(record.status)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-stone-200 dark:divide-stone-800 md:hidden">
            {records.map((record) => (
              <div key={record.id} className="p-4">
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
                      <Video className="h-5 w-5 text-stone-500" />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-100">
                        {record.sessionTitle}
                      </p>
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        {record.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(record.status)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-stone-500 dark:text-stone-400">Date</p>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {formatDate(record.sessionDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-stone-500 dark:text-stone-400">Duration</p>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {record.duration} min
                    </p>
                  </div>
                  <div>
                    <p className="text-stone-500 dark:text-stone-400">Joined</p>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {record.joinedAt ? formatTime(record.joinedAt) : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-stone-500 dark:text-stone-400">Status</p>
                    {getStatusBadge(record.status)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900">
          <Calendar className="mx-auto h-12 w-12 text-stone-300 dark:text-stone-600" />
          <h3 className="mt-4 text-lg font-medium text-neutral-900 dark:text-neutral-100">
            No records
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}

export default AttendanceTable;

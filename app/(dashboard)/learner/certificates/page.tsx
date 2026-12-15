"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  Download,
  Calendar,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatedGridItem } from "@/app/components/ui/animated-card";
import { BackgroundGradient } from "@/app/components/ui/background-gradient";
import { cn } from "@/app/lib/utils";

interface Certificate {
  id: string;
  certificateNumber: string;
  status: string;
  issuedAt: string | null;
  expiresAt: string | null;
  downloadUrl: string | null;
  verificationUrl: string | null;
  course: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
  };
  cohort: {
    id: string;
    name: string;
  };
  finalScore: number;
}

interface CertificatesData {
  certificates: Certificate[];
  summary: {
    total: number;
    issued: number;
    pending: number;
    expired: number;
  };
}

export default function LearnerCertificatesPage() {
  const [data, setData] = useState<CertificatesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);

  useEffect(() => {
    async function fetchCertificates() {
      try {
        const res = await fetch("/api/learner/certificates");
        if (res.ok) {
          const certificatesData = await res.json();
          setData(certificatesData);
        }
      } catch (error) {
        console.error("Failed to fetch certificates:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCertificates();
  }, []);

  const getDisplayStatus = (cert: Certificate) => {
    if (cert.expiresAt && new Date(cert.expiresAt) < new Date()) {
      return "expired";
    }
    return cert.status;
  };

  const filteredCertificates = data?.certificates.filter((cert) => {
    const matchesSearch =
      cert.course?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cert.cohort?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cert.certificateNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const displayStatus = getDisplayStatus(cert);
    const matchesStatus = statusFilter === "all" || displayStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusBadge = (cert: Certificate) => {
    const status = getDisplayStatus(cert);
    const styles: Record<string, string> = {
      issued: "bg-gradient-to-r from-green-400/70 to-emerald-500/70 text-white",
      pending: "bg-gradient-to-r from-yellow-400/70 to-orange-400/70 text-white",
      expired: "bg-gradient-to-r from-red-400/70 to-red-500/70 text-white",
      revoked: "bg-gradient-to-r from-stone-300/70 to-stone-400/70 text-white",
    };
    return (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={cn("rounded-full px-3 py-1 text-xs font-medium shadow-sm", styles[status] || styles.pending)}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </motion.span>
    );
  };

  const handleDownload = async (certificate: Certificate) => {
    if (certificate.downloadUrl) {
      window.open(certificate.downloadUrl, "_blank");
    } else {
      alert("Certificate PDF is not available yet. Please try again later.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-8 w-8 rounded-full border-4 border-stone-200 border-t-yellow-500"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Animated Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            Certificates
          </h1>
          <motion.div
            animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <Award className="h-7 w-7 text-yellow-500" />
          </motion.div>
        </div>
        <p className="mt-2 text-stone-500 dark:text-stone-400">
          View and download your earned certificates
        </p>
      </motion.div>

      {/* Summary Stats with Acernity UI */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-4">
          <AnimatedGridItem index={0}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-purple-400/70 to-purple-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Total</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-1 text-3xl font-bold text-neutral-900 dark:text-neutral-100"
                >
                  {data.summary.total}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={1}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-green-400/70 to-emerald-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Issued</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-1 text-3xl font-bold text-green-600 dark:text-green-400"
                >
                  {data.summary.issued}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={2}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-yellow-400/70 to-orange-400/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Pending</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-1 text-3xl font-bold text-yellow-600 dark:text-yellow-400"
                >
                  {data.summary.pending}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>

          <AnimatedGridItem index={3}>
            <motion.div
              whileHover={{ scale: 1.05, y: -5 }}
              className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50 p-5 dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-red-400/70 to-red-500/70 opacity-10 blur-2xl transition-opacity group-hover:opacity-20" />
              <div className="relative">
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Expired</p>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-1 text-3xl font-bold text-red-600 dark:text-red-400"
                >
                  {data.summary.expired}
                </motion.p>
              </div>
            </motion.div>
          </AnimatedGridItem>
        </div>
      )}

      {/* Search and Filter with Animations */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search certificates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-stone-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-stone-700 dark:bg-stone-800 dark:text-neutral-100 dark:focus:border-blue-400 sm:w-64"
          />
        </div>
        <div className="flex gap-2">
          {["all", "issued", "pending", "expired"].map((status, index) => (
            <motion.button
              key={status}
              onClick={() => setStatusFilter(status)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 + index * 0.1 }}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-all",
                statusFilter === status
                  ? "bg-gradient-to-r from-yellow-500/80 to-orange-500/80 text-white shadow-none hover:shadow-md"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700"
              )}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Certificates Grid with Animations */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filteredCertificates?.map((certificate, index) => (
            <motion.div
              key={certificate.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              layout
            >
              <BackgroundGradient containerClassName="rounded-2xl h-full">
                <div className="group relative h-full overflow-hidden rounded-2xl bg-white dark:bg-stone-900">
                  {/* Certificate Preview */}
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20">
                    {/* Decorative border pattern */}
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: index * 0.05 + 0.2 }}
                      className="absolute inset-4 rounded-lg border-2 border-dashed border-amber-300 dark:border-amber-700"
                    />

                    {/* Certificate content preview */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                      <motion.div
                        animate={{ rotate: [0, 5, -5, 0] }}
                        transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                      >
                        <Award className="mb-2 h-12 w-12 text-yellow-500" />
                      </motion.div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-600 dark:text-stone-400">
                        Certificate of Completion
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {certificate.course.title}
                      </p>
                    </div>

                    {/* Status badge */}
                    <div className="absolute right-3 top-3">
                      {getStatusBadge(certificate)}
                    </div>

                    {/* Hover overlay */}
                    {certificate.status === "issued" && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        whileHover={{ opacity: 1 }}
                        className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 backdrop-blur-sm"
                      >
                        <motion.button
                          onClick={() => handleDownload(certificate)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow-md hover:bg-stone-100"
                        >
                          <Download className="h-4 w-4" />
                          Download
                        </motion.button>
                        {certificate.verificationUrl && (
                          <motion.a
                            href={certificate.verificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500/80 to-indigo-500/80 px-4 py-2 text-sm font-medium text-white shadow-md"
                          >
                            <ExternalLink className="h-4 w-4" />
                            Verify
                          </motion.a>
                        )}
                      </motion.div>
                    )}
                  </div>

                  {/* Certificate Info */}
                  <div className="p-5">
                    <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {certificate.course.title}
                    </h3>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {certificate.cohort.name}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
                      {certificate.issuedAt ? (
                        <span className="flex items-center gap-1 text-stone-500 dark:text-stone-400">
                          <Calendar className="h-4 w-4" />
                          {formatDate(certificate.issuedAt)}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                          <Clock className="h-4 w-4" />
                          Processing
                        </span>
                      )}
                      <span className="flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                        <CheckCircle2 className="h-4 w-4" />
                        {certificate.finalScore}%
                      </span>
                    </div>

                    {certificate.expiresAt && (
                      <p className="mt-2 text-xs text-stone-400 dark:text-stone-500">
                        Expires: {formatDate(certificate.expiresAt)}
                      </p>
                    )}

                    <p className="mt-2 font-mono text-xs text-stone-400 dark:text-stone-500">
                      #{certificate.certificateNumber}
                    </p>
                  </div>
                </div>
              </BackgroundGradient>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredCertificates?.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-stone-900"
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <Award className="mx-auto h-16 w-16 text-stone-300 dark:text-stone-600" />
          </motion.div>
          <h3 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No certificates found
          </h3>
          <p className="mt-2 text-stone-500 dark:text-stone-400">
            {data?.certificates.length === 0
              ? "Complete courses to earn certificates."
              : "No certificates match your search criteria."}
          </p>
        </motion.div>
      )}

      {/* Certificate Detail Modal with Animations */}
      <AnimatePresence>
        {selectedCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedCertificate(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-stone-900"
            >
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    Certificate Details
                  </h2>
                  <p className="mt-1 font-mono text-sm text-stone-500 dark:text-stone-400">
                    #{selectedCertificate.certificateNumber}
                  </p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSelectedCertificate(null)}
                  className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <X className="h-5 w-5" />
                </motion.button>
              </div>

              <div className="space-y-4">
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Course</p>
                  <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                    {selectedCertificate.course.title}
                  </p>
                </div>
                <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                  <p className="text-sm text-stone-500 dark:text-stone-400">Cohort</p>
                  <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                    {selectedCertificate.cohort.name}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                    <p className="text-sm text-stone-500 dark:text-stone-400">Issued</p>
                    <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                      {selectedCertificate.issuedAt
                        ? formatDate(selectedCertificate.issuedAt)
                        : "Pending"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
                    <p className="text-sm text-stone-500 dark:text-stone-400">Final Score</p>
                    <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                      {selectedCertificate.finalScore}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCertificate(null)}
                  className="rounded-lg border border-stone-200 px-4 py-2 font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
                >
                  Close
                </motion.button>
                {selectedCertificate.status === "issued" && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDownload(selectedCertificate)}
                    className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-yellow-500/80 to-orange-500/80 px-4 py-2 font-medium text-white shadow-none hover:shadow-md"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF
                  </motion.button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

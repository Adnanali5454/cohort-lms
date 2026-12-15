"use client";

import { useState } from "react";
import {
  Award,
  Download,
  Share2,
  ExternalLink,
  CheckCircle2,
  Calendar,
  User,
  X,
  Copy,
  Check,
} from "lucide-react";

interface CertificateViewerProps {
  certificate: {
    id: string;
    certificateNumber: string;
    status: string;
    issuedAt: string | null;
    expiresAt: string | null;
    pdfUrl: string | null;
    verificationUrl: string | null;
    courseName: string;
    learnerName: string;
    completedAt: string;
    score: number;
    organizationName?: string;
    mentorName?: string;
  };
  onDownload?: () => void;
  onClose?: () => void;
  isModal?: boolean;
}

export function CertificateViewer({
  certificate,
  onDownload,
  onClose,
  isModal = false,
}: CertificateViewerProps) {
  const [copied, setCopied] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleCopyLink = async () => {
    if (certificate.verificationUrl) {
      await navigator.clipboard.writeText(certificate.verificationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share && certificate.verificationUrl) {
      try {
        await navigator.share({
          title: `Certificate - ${certificate.courseName}`,
          text: `I've completed ${certificate.courseName}! Verify my certificate here:`,
          url: certificate.verificationUrl,
        });
      } catch (error) {
        // User cancelled or sharing failed
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const content = (
    <div className={`${isModal ? "" : "rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"}`}>
      {/* Header */}
      {isModal && (
        <div className="flex items-start justify-between border-b border-stone-200 p-6 dark:border-stone-800">
          <div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              Certificate
            </h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
              #{certificate.certificateNumber}
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-5 w-5 text-stone-500" />
            </button>
          )}
        </div>
      )}

      {/* Certificate Preview */}
      <div className="p-6">
        <div className="relative mx-auto max-w-2xl overflow-hidden rounded-xl border-4 border-stone-200 bg-gradient-to-br from-stone-50 to-stone-100 p-8 dark:border-stone-700 dark:from-stone-900 dark:to-stone-800">
          {/* Decorative border */}
          <div className="absolute inset-2 rounded-lg border-2 border-dashed border-stone-300 dark:border-stone-600" />

          {/* Corner decorations */}
          <div className="absolute left-4 top-4 h-8 w-8 border-l-4 border-t-4 border-yellow-500 dark:border-yellow-400" />
          <div className="absolute right-4 top-4 h-8 w-8 border-r-4 border-t-4 border-yellow-500 dark:border-yellow-400" />
          <div className="absolute bottom-4 left-4 h-8 w-8 border-b-4 border-l-4 border-yellow-500 dark:border-yellow-400" />
          <div className="absolute bottom-4 right-4 h-8 w-8 border-b-4 border-r-4 border-yellow-500 dark:border-yellow-400" />

          {/* Content */}
          <div className="relative text-center">
            <Award className="mx-auto h-16 w-16 text-yellow-500" />

            <p className="mt-4 text-sm font-medium uppercase tracking-widest text-stone-500 dark:text-stone-400">
              Certificate of Completion
            </p>

            <h3 className="mt-6 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {certificate.learnerName}
            </h3>

            <p className="mt-2 text-stone-600 dark:text-stone-400">
              has successfully completed
            </p>

            <h4 className="mt-4 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              {certificate.courseName}
            </h4>

            <div className="mt-6 flex items-center justify-center gap-8 text-sm text-stone-500 dark:text-stone-400">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(certificate.completedAt)}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span>Score: {certificate.score}%</span>
              </div>
            </div>

            {certificate.organizationName && (
              <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">
                Issued by {certificate.organizationName}
              </p>
            )}

            {certificate.mentorName && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                <User className="h-4 w-4" />
                <span>Instructor: {certificate.mentorName}</span>
              </div>
            )}

            <p className="mt-6 font-mono text-xs text-stone-400 dark:text-stone-500">
              Certificate ID: {certificate.certificateNumber}
            </p>
          </div>
        </div>

        {/* Certificate Details */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
            <p className="text-sm text-stone-500 dark:text-stone-400">Issued</p>
            <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
              {certificate.issuedAt ? formatDate(certificate.issuedAt) : "Pending"}
            </p>
          </div>
          <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800">
            <p className="text-sm text-stone-500 dark:text-stone-400">Expires</p>
            <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
              {certificate.expiresAt ? formatDate(certificate.expiresAt) : "Never"}
            </p>
          </div>
        </div>

        {/* Verification URL */}
        {certificate.verificationUrl && (
          <div className="mt-4 rounded-lg border border-stone-200 p-4 dark:border-stone-700">
            <p className="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              Verification Link
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={certificate.verificationUrl}
                readOnly
                className="flex-1 rounded-lg bg-stone-50 px-3 py-2 font-mono text-sm text-stone-600 dark:bg-stone-800 dark:text-stone-400"
              />
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-2 rounded-lg bg-stone-100 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200 dark:bg-stone-700 dark:text-stone-300 dark:hover:bg-stone-600"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 border-t border-stone-200 p-6 dark:border-stone-800">
        {certificate.verificationUrl && (
          <a
            href={certificate.verificationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <ExternalLink className="h-4 w-4" />
            Verify
          </a>
        )}
        <button
          onClick={handleShare}
          className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
        {certificate.pdfUrl && (
          <a
            href={certificate.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (onDownload) {
                e.preventDefault();
                onDownload();
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </a>
        )}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white dark:bg-stone-900">
          {content}
        </div>
      </div>
    );
  }

  return content;
}

export default CertificateViewer;

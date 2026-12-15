"use client";

import { useState, useEffect } from "react";
import {
    CreditCard,
    Check,
    Users,
    BookOpen,
    UserCog,
    Zap,
    Crown,
    ArrowUpRight,
    Receipt,
    AlertCircle,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface SubscriptionPlan {
    id: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    interval: string;
    maxLearners: number;
    maxCourses: number;
    maxMentors: number;
    maxStorage: number;
    features: string[] | null;
    sortOrder: number;
}

interface Subscription {
    id: string;
    planId: string;
    status: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    plan: SubscriptionPlan;
}

interface Payment {
    id: string;
    amount: number;
    currency: string;
    status: string;
    description: string | null;
    paidAt: string | null;
    createdAt: string;
}

interface UsageData {
    learners: number;
    courses: number;
    mentors: number;
}

// =============================================================================
// Component
// =============================================================================

export default function AdminBillingPage() {
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [usage, setUsage] = useState<UsageData>({ learners: 0, courses: 0, mentors: 0 });
    const [loading, setLoading] = useState(true);
    const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    async function fetchData() {
        setLoading(true);
        try {
            const [plansRes, subRes] = await Promise.all([
                fetch("/api/subscriptions/plans"),
                fetch("/api/subscriptions"),
            ]);

            if (plansRes.ok) {
                const plansData = await plansRes.json();
                setPlans(plansData);
            }

            if (subRes.ok) {
                const subData = await subRes.json();
                setSubscription(subData.subscription);
                setUsage(subData.usage || { learners: 0, courses: 0, mentors: 0 });
                if (subData.subscription?.payments) {
                    setPayments(subData.subscription.payments);
                }
            }
        } catch (error) {
            console.error("Failed to fetch billing data:", error);
        } finally {
            setLoading(false);
        }
    }

    async function handleSubscribe(planId: string) {
        setProcessingPlanId(planId);
        try {
            // Create order
            const res = await fetch("/api/payments/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ planId }),
            });

            if (!res.ok) {
                const errData = await res.json();
                alert(errData.error || "Failed to create order");
                return;
            }

            const orderData = await res.json();

            // Load Razorpay
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            document.body.appendChild(script);

            script.onload = () => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const options: any = {
                    key: orderData.keyId,
                    amount: orderData.amount,
                    currency: orderData.currency,
                    name: "LMS Platform",
                    description: `${orderData.planName} Plan Subscription`,
                    order_id: orderData.orderId,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    handler: async function (response: any) {
                        try {
                            const verifyRes = await fetch("/api/payments/verify", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_signature: response.razorpay_signature,
                                    subscriptionId: orderData.subscriptionId,
                                }),
                            });

                            if (verifyRes.ok) {
                                fetchData();
                            } else {
                                alert("Payment verification failed. Please contact support.");
                            }
                        } catch {
                            alert("Payment verification failed. Please contact support.");
                        }
                    },
                    theme: {
                        color: "#18181b",
                    },
                };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const rzp = new (window as any).Razorpay(options);
                rzp.open();
            };
        } catch (error) {
            console.error("Payment error:", error);
            alert("Something went wrong. Please try again.");
        } finally {
            setProcessingPlanId(null);
        }
    }

    function formatPrice(price: number, currency: string) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            minimumFractionDigits: 0,
        }).format(price);
    }

    function formatDate(dateStr: string | null) {
        if (!dateStr) return "—";
        return new Date(dateStr).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    const statusColors: Record<string, string> = {
        active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
        trialing: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
        past_due: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
        cancelled: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
        expired: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
        captured: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
        created: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
        failed: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    };

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                    Billing & Subscription
                </h1>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    Manage your subscription plan, payments, and billing history
                </p>
            </div>

            {/* Current Subscription Card */}
            {subscription && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-950">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-3">
                                <Crown className="h-6 w-6 text-amber-500" />
                                <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                                    {subscription.plan.name} Plan
                                </h2>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors[subscription.status] || statusColors.created
                                        }`}
                                >
                                    {subscription.status.replace("_", " ").toUpperCase()}
                                </span>
                            </div>
                            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                                {subscription.plan.description}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                                {formatPrice(subscription.plan.price, subscription.plan.currency)}
                            </p>
                            <p className="text-xs text-stone-500">
                                per {subscription.plan.interval === "monthly" ? "month" : "year"}
                            </p>
                        </div>
                    </div>

                    {/* Period info */}
                    <div className="mt-4 flex gap-6 border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
                        <div>
                            <span className="text-stone-500 dark:text-stone-400">Current period: </span>
                            <span className="font-medium text-stone-700 dark:text-stone-300">
                                {formatDate(subscription.currentPeriodStart)} — {formatDate(subscription.currentPeriodEnd)}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Usage Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    {
                        label: "Learners",
                        value: usage.learners,
                        max: subscription?.plan.maxLearners || 50,
                        icon: Users,
                    },
                    {
                        label: "Courses",
                        value: usage.courses,
                        max: subscription?.plan.maxCourses || 5,
                        icon: BookOpen,
                    },
                    {
                        label: "Mentors",
                        value: usage.mentors,
                        max: subscription?.plan.maxMentors || 5,
                        icon: UserCog,
                    },
                ].map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-950"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <stat.icon className="h-4 w-4 text-stone-400" />
                                <span className="text-sm font-medium text-stone-600 dark:text-stone-400">
                                    {stat.label}
                                </span>
                            </div>
                            {stat.value >= stat.max && (
                                <AlertCircle className="h-4 w-4 text-amber-500" />
                            )}
                        </div>
                        <p className="mt-2 text-2xl font-bold text-stone-900 dark:text-stone-100">
                            {stat.value}
                            <span className="text-sm font-normal text-stone-400"> / {stat.max}</span>
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                            <div
                                className={`h-full rounded-full transition-all ${stat.value / stat.max > 0.9 ? "bg-amber-500" : "bg-stone-900 dark:bg-stone-100"
                                    }`}
                                style={{ width: `${Math.min(100, (stat.value / stat.max) * 100)}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Available Plans */}
            <div>
                <h2 className="mb-4 text-lg font-bold text-stone-900 dark:text-stone-100">
                    Available Plans
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {plans.map((plan) => {
                        const isCurrentPlan = subscription?.planId === plan.id;
                        const features = (plan.features as string[]) || [];

                        return (
                            <div
                                key={plan.id}
                                className={`relative rounded-xl border p-6 transition-shadow hover:shadow-lg ${isCurrentPlan
                                        ? "border-stone-900 bg-stone-50 dark:border-stone-100 dark:bg-stone-900"
                                        : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950"
                                    }`}
                            >
                                {isCurrentPlan && (
                                    <span className="absolute -top-3 left-4 rounded-full bg-stone-900 px-3 py-0.5 text-xs font-semibold text-white dark:bg-stone-100 dark:text-stone-900">
                                        Current Plan
                                    </span>
                                )}

                                <div className="mb-4">
                                    <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                                        {plan.name}
                                    </h3>
                                    {plan.description && (
                                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                                            {plan.description}
                                        </p>
                                    )}
                                </div>

                                <div className="mb-4">
                                    <span className="text-3xl font-bold text-stone-900 dark:text-stone-100">
                                        {formatPrice(plan.price, plan.currency)}
                                    </span>
                                    <span className="text-sm text-stone-500">
                                        /{plan.interval === "monthly" ? "mo" : "yr"}
                                    </span>
                                </div>

                                <div className="mb-4 space-y-1 text-sm text-stone-600 dark:text-stone-400">
                                    <div className="flex items-center gap-2">
                                        <Users className="h-3.5 w-3.5" />
                                        <span>Up to {plan.maxLearners} learners</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <BookOpen className="h-3.5 w-3.5" />
                                        <span>Up to {plan.maxCourses} courses</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <UserCog className="h-3.5 w-3.5" />
                                        <span>Up to {plan.maxMentors} mentors</span>
                                    </div>
                                </div>

                                {features.length > 0 && (
                                    <ul className="mb-4 space-y-1.5">
                                        {features.map((feature, i) => (
                                            <li
                                                key={i}
                                                className="flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400"
                                            >
                                                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                                                <span>{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <button
                                    onClick={() => !isCurrentPlan && handleSubscribe(plan.id)}
                                    disabled={isCurrentPlan || !!processingPlanId}
                                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${isCurrentPlan
                                            ? "cursor-default bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500"
                                            : "bg-stone-900 text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                                        }`}
                                >
                                    {processingPlanId === plan.id ? (
                                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                    ) : isCurrentPlan ? (
                                        "Current Plan"
                                    ) : (
                                        <>
                                            <Zap className="h-4 w-4" />
                                            Upgrade
                                            <ArrowUpRight className="h-3 w-3" />
                                        </>
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Payment History */}
            <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-stone-900 dark:text-stone-100">
                    <Receipt className="h-5 w-5" />
                    Payment History
                </h2>
                <div className="rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-950">
                    {payments.length === 0 ? (
                        <div className="flex h-32 items-center justify-center text-sm text-stone-400">
                            <CreditCard className="mr-2 h-5 w-5" />
                            No payments yet
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-stone-100 dark:border-stone-800">
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-stone-500">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-stone-500">Description</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-stone-500">Amount</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-stone-500">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map((payment) => (
                                    <tr
                                        key={payment.id}
                                        className="border-b border-stone-50 last:border-0 dark:border-stone-800/50"
                                    >
                                        <td className="px-4 py-3 text-sm text-stone-700 dark:text-stone-300">
                                            {formatDate(payment.paidAt || payment.createdAt)}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-stone-700 dark:text-stone-300">
                                            {payment.description || "Subscription Payment"}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-stone-100">
                                            {formatPrice(payment.amount / 100, payment.currency)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColors[payment.status] || statusColors.created
                                                    }`}
                                            >
                                                {payment.status.toUpperCase()}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}

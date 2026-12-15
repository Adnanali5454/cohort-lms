"use client";

import { useState, useEffect } from "react";
import {
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Package,
    Check,
    IndianRupee,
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
    isActive: boolean;
    sortOrder: number;
}

const emptyPlan = {
    name: "",
    description: "",
    price: 0,
    currency: "INR",
    interval: "monthly",
    maxLearners: 50,
    maxCourses: 5,
    maxMentors: 5,
    maxStorage: 10,
    features: [] as string[],
    sortOrder: 0,
};

// =============================================================================
// Component
// =============================================================================

export default function SuperAdminPlansPage() {
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<string | null>(null);
    const [creating, setCreating] = useState(false);
    const [formData, setFormData] = useState(emptyPlan);
    const [featureInput, setFeatureInput] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchPlans();
    }, []);

    async function fetchPlans() {
        setLoading(true);
        try {
            const res = await fetch("/api/subscriptions/plans");
            if (res.ok) {
                const data = await res.json();
                setPlans(data);
            }
        } catch (error) {
            console.error("Failed to fetch plans:", error);
        } finally {
            setLoading(false);
        }
    }

    function startEdit(plan: SubscriptionPlan) {
        setEditing(plan.id);
        setFormData({
            name: plan.name,
            description: plan.description || "",
            price: plan.price,
            currency: plan.currency,
            interval: plan.interval,
            maxLearners: plan.maxLearners,
            maxCourses: plan.maxCourses,
            maxMentors: plan.maxMentors,
            maxStorage: plan.maxStorage,
            features: (plan.features as string[]) || [],
            sortOrder: plan.sortOrder,
        });
        setCreating(false);
    }

    function startCreate() {
        setCreating(true);
        setEditing(null);
        setFormData({ ...emptyPlan });
        setFeatureInput("");
    }

    function cancelEdit() {
        setEditing(null);
        setCreating(false);
        setFormData({ ...emptyPlan });
    }

    function addFeature() {
        if (featureInput.trim()) {
            setFormData({ ...formData, features: [...formData.features, featureInput.trim()] });
            setFeatureInput("");
        }
    }

    function removeFeature(index: number) {
        setFormData({
            ...formData,
            features: formData.features.filter((_, i) => i !== index),
        });
    }

    async function handleSave() {
        setSaving(true);
        try {
            if (creating) {
                const res = await fetch("/api/subscriptions/plans", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(formData),
                });
                if (res.ok) {
                    cancelEdit();
                    fetchPlans();
                }
            } else if (editing) {
                const res = await fetch("/api/subscriptions/plans", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: editing, ...formData }),
                });
                if (res.ok) {
                    cancelEdit();
                    fetchPlans();
                }
            }
        } catch (error) {
            console.error("Failed to save plan:", error);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Are you sure you want to deactivate this plan?")) return;
        try {
            const res = await fetch(`/api/subscriptions/plans?id=${id}`, {
                method: "DELETE",
            });
            if (res.ok) {
                fetchPlans();
            }
        } catch (error) {
            console.error("Failed to delete plan:", error);
        }
    }

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-stone-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                        Subscription Plans
                    </h1>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                        Manage subscription plans for organizations
                    </p>
                </div>
                <button
                    onClick={startCreate}
                    className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                >
                    <Plus className="h-4 w-4" />
                    Add Plan
                </button>
            </div>

            {/* Create/Edit Form */}
            {(creating || editing) && (
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-950">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                            {creating ? "Create New Plan" : "Edit Plan"}
                        </h2>
                        <button onClick={cancelEdit} className="text-stone-400 hover:text-stone-600">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                placeholder="e.g. Starter, Pro, Enterprise"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Price (₹)</label>
                            <input
                                type="number"
                                value={formData.price}
                                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Billing Interval</label>
                            <select
                                value={formData.interval}
                                onChange={(e) => setFormData({ ...formData, interval: e.target.value })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            >
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Max Learners</label>
                            <input
                                type="number"
                                value={formData.maxLearners}
                                onChange={(e) => setFormData({ ...formData, maxLearners: Number(e.target.value) })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Max Courses</label>
                            <input
                                type="number"
                                value={formData.maxCourses}
                                onChange={(e) => setFormData({ ...formData, maxCourses: Number(e.target.value) })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Max Mentors</label>
                            <input
                                type="number"
                                value={formData.maxMentors}
                                onChange={(e) => setFormData({ ...formData, maxMentors: Number(e.target.value) })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <div className="md:col-span-2 lg:col-span-3">
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Description</label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                rows={2}
                                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                            />
                        </div>
                        <div className="md:col-span-2 lg:col-span-3">
                            <label className="mb-1 block text-xs font-semibold text-stone-500">Features</label>
                            <div className="flex flex-wrap gap-2 mb-2">
                                {formData.features.map((f, i) => (
                                    <span
                                        key={i}
                                        className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                                    >
                                        <Check className="h-3 w-3 text-emerald-500" />
                                        {f}
                                        <button onClick={() => removeFeature(i)} className="ml-1 text-stone-400 hover:text-red-500">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={featureInput}
                                    onChange={(e) => setFeatureInput(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addFeature())}
                                    className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                                    placeholder="Add a feature and press Enter"
                                />
                                <button
                                    onClick={addFeature}
                                    className="rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400"
                                >
                                    Add
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            onClick={cancelEdit}
                            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-400"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !formData.name}
                            className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                        >
                            {saving ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            {creating ? "Create Plan" : "Save Changes"}
                        </button>
                    </div>
                </div>
            )}

            {/* Plans List */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-950"
                    >
                        <div className="mb-3 flex items-start justify-between">
                            <div className="flex items-center gap-2">
                                <Package className="h-5 w-5 text-stone-400" />
                                <h3 className="font-bold text-stone-900 dark:text-stone-100">{plan.name}</h3>
                            </div>
                            <div className="flex gap-1">
                                <button
                                    onClick={() => startEdit(plan)}
                                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                                >
                                    <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(plan.id)}
                                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {plan.description && (
                            <p className="mb-3 text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                                {plan.description}
                            </p>
                        )}

                        <div className="mb-3 flex items-baseline gap-1">
                            <IndianRupee className="h-4 w-4 text-stone-500" />
                            <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">
                                {plan.price.toLocaleString("en-IN")}
                            </span>
                            <span className="text-xs text-stone-500">
                                /{plan.interval === "monthly" ? "mo" : "yr"}
                            </span>
                        </div>

                        <div className="space-y-1 text-xs text-stone-600 dark:text-stone-400">
                            <p>👥 {plan.maxLearners} learners · 📚 {plan.maxCourses} courses · 🧑‍🏫 {plan.maxMentors} mentors</p>
                            <p>💾 {plan.maxStorage} GB storage</p>
                        </div>

                        {plan.features && (plan.features as string[]).length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1">
                                {(plan.features as string[]).slice(0, 3).map((f, i) => (
                                    <span
                                        key={i}
                                        className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                                    >
                                        {f}
                                    </span>
                                ))}
                                {(plan.features as string[]).length > 3 && (
                                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] text-stone-400 dark:bg-stone-800">
                                        +{(plan.features as string[]).length - 3}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {plans.length === 0 && !creating && (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-200 dark:border-stone-800">
                    <Package className="mb-2 h-8 w-8 text-stone-300" />
                    <p className="text-sm text-stone-400">No plans created yet</p>
                    <button
                        onClick={startCreate}
                        className="mt-2 text-sm font-semibold text-stone-700 underline hover:text-stone-900 dark:text-stone-300"
                    >
                        Create your first plan
                    </button>
                </div>
            )}
        </div>
    );
}

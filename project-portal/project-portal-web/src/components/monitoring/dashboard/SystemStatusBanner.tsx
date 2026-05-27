'use client';

import React from 'react';
import { useStore } from '@/lib/store/store';
import { selectOverallHealthStatus, selectActiveAlerts } from '@/lib/store/health/health.selectors';
import { CheckCircle, AlertTriangle, XCircle, HelpCircle, Activity, AlertOctagon } from 'lucide-react';

export default function SystemStatusBanner() {
    const status = useStore(selectOverallHealthStatus);
    const detailedStatus = useStore((state) => state.detailedStatus);
    const services = useStore((state) => state.services);
    const activeAlerts = useStore(selectActiveAlerts);
    const isLoading = useStore((state) => state.healthLoading.isFetchingStatus);
    const statusError = useStore((state) => state.healthErrors.status);

    if (isLoading) {
        return (
            <div className="w-full p-4 rounded-lg bg-gray-50 border border-gray-200 animate-pulse text-gray-500 flex items-center gap-3">
                <div className="w-5 h-5 bg-gray-300 rounded-full shrink-0"></div>
                <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-300 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/3"></div>
                </div>
            </div>
        );
    }

    if (statusError) {
        return (
            <div className="w-full p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <div>
                    <h3 className="font-semibold text-sm">Failed to retrieve system status</h3>
                    <p className="text-xs opacity-90">{statusError}</p>
                </div>
            </div>
        );
    }

    if (!detailedStatus) {
        return (
            <div className="w-full p-4 rounded-lg bg-gray-50 border border-gray-200 text-gray-700 flex items-center gap-4">
                <HelpCircle className="w-6 h-6 text-gray-400 shrink-0" />
                <div>
                    <h3 className="font-semibold text-base">System Status Unknown</h3>
                    <p className="text-sm opacity-80">No detailed health data is currently available.</p>
                </div>
            </div>
        );
    }

    const getConfig = () => {
        switch (status) {
            case 'Healthy':
                return {
                    color: 'bg-emerald-50 text-emerald-900 border-emerald-200',
                    icon: <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />,
                    message: 'All Systems Operational',
                };
            case 'Degraded':
                return {
                    color: 'bg-amber-50 text-amber-900 border-amber-200',
                    icon: <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />,
                    message: 'System Experiencing Degraded Performance',
                };
            case 'Unhealthy':
                return {
                    color: 'bg-rose-50 text-rose-900 border-rose-200',
                    icon: <XCircle className="w-6 h-6 text-rose-600 shrink-0" />,
                    message: 'Critical System Outage',
                };
            default:
                return {
                    color: 'bg-gray-50 text-gray-800 border-gray-200',
                    icon: <HelpCircle className="w-6 h-6 text-gray-500 shrink-0" />,
                    message: 'System Status Unknown',
                };
        }
    };

    const config = getConfig();

    // Identify affected (Degraded or Unhealthy) services
    const affectedServices = (services || []).filter(
        (service) => service && (service.status === 'Degraded' || service.status === 'Unhealthy')
    );

    // Format timestamp nicely
    const formattedTimestamp = detailedStatus.timestamp
        ? new Date(detailedStatus.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : 'N/A';

    return (
        <div className={`w-full p-5 rounded-xl border flex flex-col gap-4 transition-all duration-300 ${config.color}`}>
            <div className="flex items-start gap-4">
                {config.icon}
                <div className="flex-1">
                    <h3 className="font-semibold text-lg leading-tight">{config.message}</h3>
                    
                    {/* Overall Indicators */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm opacity-80">
                        <span>Last updated: {formattedTimestamp}</span>
                        {typeof detailedStatus.totalServicesCount === 'number' && detailedStatus.totalServicesCount > 0 && (
                            <>
                                <span className="hidden md:inline">•</span>
                                <span className="flex items-center gap-1">
                                    <Activity className="w-3.5 h-3.5" />
                                    {detailedStatus.healthyServicesCount}/{detailedStatus.totalServicesCount} Services Healthy
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Affected Services Listing */}
            {affectedServices.length > 0 && (
                <div className="pl-10 text-sm border-t border-current/10 pt-3">
                    <span className="font-semibold block mb-1">Affected Services:</span>
                    <ul className="list-disc pl-5 space-y-0.5">
                        {affectedServices.map((service) => (
                            <li key={service.serviceId}>
                                <span className="font-medium">{service.serviceName}</span> is currently{' '}
                                <span className="font-bold underline">{service.status.toLowerCase()}</span> (Uptime: {service.uptimePercentage}%)
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Active Alerts/Issues Listing */}
            {activeAlerts && activeAlerts.length > 0 && (
                <div className="pl-10 text-sm border-t border-current/10 pt-3">
                    <span className="font-semibold flex items-center gap-1.5 mb-1.5 text-rose-800">
                        <AlertOctagon className="w-4 h-4" />
                        Active Issues ({activeAlerts.length}):
                    </span>
                    <div className="space-y-2">
                        {activeAlerts.map((alert) => (
                            <div key={alert.id} className="p-2 rounded bg-white/60 border border-current/10 text-xs">
                                <span className="font-semibold block">{alert.title}</span>
                                <span className="opacity-95">{alert.message}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

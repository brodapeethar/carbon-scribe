import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import SystemStatusBanner from '@/components/monitoring/dashboard/SystemStatusBanner';
import { useStore } from '@/lib/store/store';

// Set up mock state interface to match Zustand shape
interface MockStoreState {
    detailedStatus: {
        overallStatus: 'Healthy' | 'Degraded' | 'Unhealthy' | 'Unknown';
        timestamp: string;
        activeAlertsCount: number;
        healthyServicesCount: number;
        totalServicesCount: number;
        uptimeStats: { period: string; value: number }[];
    } | null;
    services: {
        serviceId: string;
        serviceName: string;
        status: 'Healthy' | 'Degraded' | 'Unhealthy' | 'Unknown';
        lastCheck: string;
        uptimePercentage: number;
    }[];
    alerts: {
        id: string;
        title: string;
        message: string;
        severity: 'Info' | 'Warning' | 'Critical';
        acknowledged: boolean;
        timestamp: string;
    }[];
    healthLoading: {
        isFetchingStatus: boolean;
    };
    healthErrors: {
        status: string | null;
    };
}

describe('SystemStatusBanner Component', () => {
    let mockState: MockStoreState;

    beforeEach(() => {
        vi.clearAllMocks();

        // Default mock state representing a healthy system
        mockState = {
            detailedStatus: {
                overallStatus: 'Healthy',
                timestamp: '2026-05-27T12:00:00Z',
                activeAlertsCount: 0,
                healthyServicesCount: 5,
                totalServicesCount: 5,
                uptimeStats: [],
            },
            services: [
                {
                    serviceId: 's1',
                    serviceName: 'Authentication Service',
                    status: 'Healthy',
                    lastCheck: '2026-05-27T12:00:00Z',
                    uptimePercentage: 100,
                },
                {
                    serviceId: 's2',
                    serviceName: 'Database API',
                    status: 'Healthy',
                    lastCheck: '2026-05-27T12:00:00Z',
                    uptimePercentage: 99.9,
                },
            ],
            alerts: [],
            healthLoading: {
                isFetchingStatus: false,
            },
            healthErrors: {
                status: null,
            },
        };

        // Wire useStore hook to return values based on selector execution on mockState
        vi.mocked(useStore).mockImplementation((selector: any) => selector(mockState));
    });

    it('should render live data from the Zustand store (Healthy state)', () => {
        render(<SystemStatusBanner />);
        expect(screen.getByText('All Systems Operational')).toBeInTheDocument();
        expect(screen.getByText(/5\/5 Services Healthy/)).toBeInTheDocument();
    });

    it('should update reactively when overall status changes to Degraded', () => {
        mockState.detailedStatus!.overallStatus = 'Degraded';
        mockState.detailedStatus!.healthyServicesCount = 4;

        render(<SystemStatusBanner />);
        expect(screen.getByText('System Experiencing Degraded Performance')).toBeInTheDocument();
        expect(screen.getByText(/4\/5 Services Healthy/)).toBeInTheDocument();
    });

    it('should update reactively when overall status changes to Unhealthy', () => {
        mockState.detailedStatus!.overallStatus = 'Unhealthy';
        mockState.detailedStatus!.healthyServicesCount = 3;

        render(<SystemStatusBanner />);
        expect(screen.getByText('Critical System Outage')).toBeInTheDocument();
        expect(screen.getByText(/3\/5 Services Healthy/)).toBeInTheDocument();
    });

    it('should render loading skeleton when fetching status', () => {
        mockState.healthLoading.isFetchingStatus = true;

        render(<SystemStatusBanner />);
        expect(screen.getByText('Checking system status...')).toBeInTheDocument();
    });

    it('should render error alert when fetching status fails', () => {
        mockState.healthErrors.status = 'Network connection timed out';

        render(<SystemStatusBanner />);
        expect(screen.getByText('Failed to retrieve system status')).toBeInTheDocument();
        expect(screen.getByText('Network connection timed out')).toBeInTheDocument();
    });

    it('should render affected services lists dynamically when present', () => {
        mockState.detailedStatus!.overallStatus = 'Degraded';
        mockState.services.push({
            serviceId: 's3',
            serviceName: 'Payment Gateway',
            status: 'Degraded',
            lastCheck: '2026-05-27T12:00:00Z',
            uptimePercentage: 94.5,
        });

        render(<SystemStatusBanner />);
        expect(screen.getByText('Affected Services:')).toBeInTheDocument();
        expect(screen.getByText('Payment Gateway')).toBeInTheDocument();
        expect(screen.getByText(/is currently degraded/i)).toBeInTheDocument();
        expect(screen.getByText(/uptime: 94.5%/i)).toBeInTheDocument();
    });

    it('should render active alerts list dynamically when present', () => {
        mockState.detailedStatus!.overallStatus = 'Degraded';
        mockState.alerts.push({
            id: 'a1',
            title: 'Latency Spike',
            message: 'Database API responses are slower than 500ms',
            severity: 'Warning',
            acknowledged: false,
            timestamp: '2026-05-27T12:00:00Z',
        });

        render(<SystemStatusBanner />);
        expect(screen.getByText('Active Issues (1):')).toBeInTheDocument();
        expect(screen.getByText('Latency Spike')).toBeInTheDocument();
        expect(screen.getByText('Database API responses are slower than 500ms')).toBeInTheDocument();
    });

    it('should format and render the last updated timestamp correctly', () => {
        // Mock localized string rendering for verification
        mockState.detailedStatus!.timestamp = '2026-05-27T14:15:30Z';
        const expectedTimeString = new Date('2026-05-27T14:15:30Z').toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });

        render(<SystemStatusBanner />);
        expect(screen.getByText(`Last updated: ${expectedTimeString}`)).toBeInTheDocument();
    });

    it('should handle missing or empty detailedStatus safely', () => {
        mockState.detailedStatus = null;

        render(<SystemStatusBanner />);
        expect(screen.getByText('System Status Unknown')).toBeInTheDocument();
        expect(screen.getByText('No detailed health data is currently available.')).toBeInTheDocument();
    });
});

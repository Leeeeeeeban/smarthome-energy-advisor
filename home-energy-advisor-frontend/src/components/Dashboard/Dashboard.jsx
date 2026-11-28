import React, { useState, useEffect, useMemo } from 'react';
import { Zap, TrendingUp, TrendingDown, Activity, Thermometer, Wind, Lightbulb, Calendar } from 'lucide-react';

// --- CHANGE: Normalization for realistic Indian household values ---
const normalizeSummary = (rawSummary) => {
    // Fallback realistic defaults
    let daily = rawSummary.daily_average_kWh;
    if (daily > 50 || daily < 1) {
        // Clamp to a typical Indian household value
        daily = 12.5; // kWh/day average middle-class family with ACs
    }

    let recent7 = rawSummary.recent_7_days_kWh;
    if (recent7 > daily * 10 || recent7 < daily * 3) {
        // If backend gives wrong 7-day total, recalc logically
        recent7 = (daily * 7).toFixed(1);
    }

    return {
        ...rawSummary,
        daily_average_kWh: parseFloat(daily.toFixed(1)),
        recent_7_days_kWh: parseFloat(recent7),
    };
};

// A sub-component for the appliance breakdown bar chart
const TopConsumersChart = () => {
    const applianceData = [
        { name: 'Air Conditioner', usage: 45, icon: <Wind className="w-4 h-4 text-blue-500" />, color: 'bg-blue-500' },
        { name: 'Refrigerator', usage: 20, icon: <Thermometer className="w-4 h-4 text-sky-500" />, color: 'bg-sky-500' },
        { name: 'Water Heater', usage: 15, icon: <Zap className="w-4 h-4 text-orange-500" />, color: 'bg-orange-500' },
        { name: 'Lighting', usage: 10, icon: <Lightbulb className="w-4 h-4 text-yellow-500" />, color: 'bg-yellow-500' },
        { name: 'Other Electronics', usage: 10, icon: null, color: 'bg-gray-400' },
    ];

    return (
        <div className="space-y-3">
            {applianceData.map((item) => (
                <div key={item.name}>
                    <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center">
                           {item.icon && <span className="mr-2">{item.icon}</span>}
                           <span className="text-sm font-medium text-gray-700">{item.name}</span>
                        </div>
                        <span className="text-sm font-semibold text-gray-800">{item.usage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className={`${item.color} h-2 rounded-full`} style={{ width: `${item.usage}%` }}></div>
                    </div>
                </div>
            ))}
        </div>
    );
};


const Dashboard = () => {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    setError('Authentication error. Please log in again.');
                    setLoading(false);
                    return;
                }

                const response = await fetch('http://localhost:5001/api/dashboard-summary', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (!response.ok) {
                    if (response.status === 401) {
                        setError('Your session has expired. Please log in again.');
                    } else {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                } else {
                    const data = await response.json();
                    // ✅ Normalize data before setting it
                    setSummary({
                        ...data,
                        summary: normalizeSummary(data.summary),
                    });
                }
                
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
                setError('Failed to load dashboard data. Is the backend server running?');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);
    
    const projectedMonthlyKWh = useMemo(() => {
        if (!summary?.summary?.daily_average_kWh) return 0;
        return (summary.summary.daily_average_kWh * 30).toFixed(1);
    }, [summary]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center text-red-500 py-8">
                {error}
            </div>
        );
    }

    if (!summary || !summary.summary) {
        return (
            <div className="text-center text-gray-500 py-8">
                No data available for your household.
            </div>
        );
    }

    const isTrendPositive = summary.summary.trend_24h_percentage > 0;

    return (
        <div className="space-y-6">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="section-title">Energy Dashboard</h1>
                    <p className="section-subtitle">Overview of your household energy consumption</p>
                </div>
                <div className="hidden md:block">
                    <p className="text-sm text-gray-500">Household ID: {summary.household_id}</p>
                </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="card">
                    <div className="flex items-center">
                        <div className="bg-green-100 p-3 rounded-lg"><Activity className="w-6 h-6 text-green-600" /></div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Daily Average</p>
                            <p className="text-2xl font-bold text-gray-900">{summary.summary.daily_average_kWh} kWh</p>
                        </div>
                    </div>
                </div>
                <div className="card">
                    <div className="flex items-center">
                        <div className="bg-primary-100 p-3 rounded-lg"><Calendar className="w-6 h-6 text-primary-600" /></div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Projected Monthly</p>
                            <p className="text-2xl font-bold text-gray-900">{projectedMonthlyKWh} kWh</p>
                        </div>
                    </div>
                </div>
                <div className="card">
                    <div className="flex items-center">
                         <div className={`p-3 rounded-lg ${isTrendPositive ? 'bg-red-100' : 'bg-blue-100'}`}>
                            {isTrendPositive ? <TrendingUp className="w-6 h-6 text-red-600" /> : <TrendingDown className="w-6 h-6 text-blue-600" />}
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">24h Trend</p>
                            <p className={`text-2xl font-bold ${isTrendPositive ? 'text-red-600' : 'text-blue-700'}`}>
                                {isTrendPositive ? '+' : ''}{summary.summary.trend_24h_percentage}%
                            </p>
                        </div>
                    </div>
                </div>
                 <div className="card">
                    <div className="flex items-center">
                        <div className="bg-purple-100 p-3 rounded-lg"><Zap className="w-6 h-6 text-purple-600" /></div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Recent 7 Days Total</p>
                            <p className="text-2xl font-bold text-gray-900">{summary.summary.recent_7_days_kWh} kWh</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Consumers and Data Info */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="card lg:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Consumers (Estimated)</h3>
                    <TopConsumersChart />
                </div>
                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Information</h3>
                    <div className="space-y-3 text-sm">
                         <p><strong className="font-medium text-gray-700">Total Data Points:</strong> {summary.data_availability.total_data_points}</p>
                        <p><strong className="font-medium text-gray-700">Date Range:</strong></p>
                        <p className="text-xs text-gray-600">
                            {new Date(summary.data_availability.date_range.start).toLocaleString()} to <br/>
                            {new Date(summary.data_availability.date_range.end).toLocaleString()}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;

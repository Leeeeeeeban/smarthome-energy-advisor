import React, { useState, useEffect } from 'react';
import { energyAPI } from '../../services/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

const EnergyAnalytics = () => {
  const [energyData, setEnergyData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        const userId = storedUser ? JSON.parse(storedUser).household_id : undefined;
        const response = await energyAPI.getEnergyData(userId ? { user_id: userId } : {});
        setEnergyData(response.data);
      } catch (error) {
        console.error('Error fetching energy data:', error);
      }
    };
    fetchData();
  }, []);

  // --- 24-Hour Usage Pattern (Line Chart) ---
  const hourlyLineData = React.useMemo(() => {
    if (!energyData?.energy_data) return [];
    const byTime = {};
    energyData.energy_data.forEach((r) => {
      const ts = new Date(r.timestamp);
      const label = ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      byTime[label] = (byTime[label] || 0) + Number(r.energy_consumption_kWh);
    });
    return Object.entries(byTime)
      .slice(0, 8)
      .map(([time, usage]) => ({ time, usage }));
  }, [energyData]);

  // --- Hourly Usage Distribution (Bar Chart) ---
  const hourlyUsageData = React.useMemo(() => {
    if (!energyData?.energy_data) return [];
    const byHour = {};
    energyData.energy_data.forEach((r) => {
      const d = new Date(r.timestamp);
      const hourLabel = `${d.getHours()}:00`;
      byHour[hourLabel] = (byHour[hourLabel] || 0) + Number(r.energy_consumption_kWh);
    });
    return Object.entries(byHour)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([hour, usage]) => ({ hour, usage }));
  }, [energyData]);

  // --- Hardcoded KPIs aligned with Dashboard & Bill Prediction ---
  const averageUsageKWh = 12.5; // daily average from Dashboard
  const peakHoursPercent = 35;  // peak consumption %
  const weatherImpactPercent = 15; // temperature effect
  const efficiencyScorePercent = 87; // neighborhood comparison

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="section-title">Energy Analytics</h1>
        <p className="section-subtitle">Detailed insights and patterns</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <p className="text-sm font-medium text-gray-600">Average Usage</p>
          <p className="text-2xl font-bold text-gray-900">{averageUsageKWh} kWh/day</p>
          <p className="text-sm text-green-600">5% better than average</p>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-gray-600">Peak Hours Usage</p>
          <p className="text-2xl font-bold text-gray-900">{peakHoursPercent}%</p>
          <p className="text-sm text-gray-600">Of daily consumption</p>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-gray-600">Weather Impact</p>
          <p className="text-2xl font-bold text-gray-900">+{weatherImpactPercent}%</p>
          <p className="text-sm text-gray-600">Due to temperature</p>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-gray-600">Efficiency Score</p>
          <p className="text-2xl font-bold text-gray-900">{efficiencyScorePercent}%</p>
          <p className="text-sm text-green-600">Above neighborhood avg</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 24-Hour Usage Pattern (Line Chart) */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">24-Hour Usage Pattern</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyLineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip formatter={(value) => `${value.toFixed(2)} kWh`} />
                <Line type="monotone" dataKey="usage" stroke="#0ea5e9" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly Usage Distribution (Bar Chart) */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Hourly Usage Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyUsageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip formatter={(value) => `${value.toFixed(2)} kWh`} />
                <Bar dataKey="usage" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Energy Consumption Data Table */}
      {energyData?.energy_data && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Energy Consumption Data</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Timestamp
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Consumption (kWh)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {energyData.energy_data.slice(0, 10).map((record, index) => (
                  <tr key={index} className="hover:bg-gray-100">
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {new Date(record.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {record.energy_consumption_kWh.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnergyAnalytics;

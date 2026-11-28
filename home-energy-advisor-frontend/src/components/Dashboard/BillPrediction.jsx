import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, CheckCircle, AlertTriangle, Lightbulb } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

const MonthlyBillChart = ({ data }) => {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip formatter={(value) => `₹${value}`} />
        <Line type="monotone" dataKey="bill" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  );
};

const BillPrediction = () => {
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 800);
        return () => clearTimeout(timer);
    }, []);

    const mockPrediction = {
        estimatedThisMonth: 3450.78,
        lastMonth: 3890.15,
        monthlyProgress: 75,
        accuracy: 92,
        costBreakdown: {
            energyCharges: 2850.55,
            fixedCharges: 250.00,
            wheelingCharges: 150.23,
            taxesAndSurcharges: 200.00,
            total: 3450.78
        },
        savingsAlerts: [
            { type: 'warning', message: 'Peak Usage High: 45% of usage is during peak hours.', savings: 250 },
            { type: 'success', message: 'Efficiency Improved: 8% reduction in base load vs. last month.', savings: 0 }
        ],
        monthlyTrend: [
            { month: 'Apr', bill: 3600 },
            { month: 'May', bill: 3890 },
            { month: 'Jun', bill: 3450 },
            { month: 'Jul', bill: 3500 },
            { month: 'Aug', bill: 3550 },
            { month: 'Sep', bill: 3400 }
        ],
        tips: [
            'Use AC during off-peak hours to save ₹250/month.',
            'Switch off water heater when not in use to save ₹150/month.',
            'Use energy-efficient lighting to save ₹100/month.',
            'Schedule washing machine during off-peak hours.'
        ]
    };

    const trendPercentage = ((mockPrediction.estimatedThisMonth - mockPrediction.lastMonth) / mockPrediction.lastMonth * 100).toFixed(1);
    const isTrendPositive = trendPercentage > 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="section-title">Bill Prediction</h1>
                <p className="section-subtitle">Monthly cost forecasting and analysis</p>
            </div>

            {/* Main Prediction Card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="card lg:col-span-2">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">Estimated This Month</h2>
                            <p className="text-4xl font-bold text-primary-600">₹{mockPrediction.estimatedThisMonth.toFixed(2)}</p>
                            <p className="text-sm text-gray-600">vs last month ₹{mockPrediction.lastMonth.toFixed(2)}</p>
                        </div>
                        <div className="text-right">
                            <div className={`flex items-center ${isTrendPositive ? 'text-red-600' : 'text-green-600'}`}>
                                {isTrendPositive ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
                                <span className="text-sm font-medium">{Math.abs(trendPercentage)}% {isTrendPositive ? 'Increase' : 'Decrease'}</span>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">Prediction Accuracy: {mockPrediction.accuracy}%</p>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-6">
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>Month Progress</span>
                            <span>{mockPrediction.monthlyProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-primary-500 h-2 rounded-full"
                                style={{ width: `${mockPrediction.monthlyProgress}%` }}
                            ></div>
                        </div>
                    </div>

                    {/* Cost Breakdown */}
                    <div>
                        <h3 className="font-medium text-gray-900 mb-4">Estimated Cost Breakdown</h3>
                        <div className="space-y-3">
                            {Object.entries(mockPrediction.costBreakdown).map(([key, value]) => (
                                <div key={key} className={`flex justify-between items-center ${key === 'total' ? 'font-bold border-t pt-2' : ''}`}>
                                    <span className="text-sm text-gray-600 capitalize">
                                        {key.replace(/([A-Z])/g, ' $1').trim()}:
                                    </span>
                                    <span className="font-medium text-gray-800">₹{value.toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Savings Alerts */}
                <div className="card">
                    <h3 className="font-semibold text-gray-900 mb-4">Savings Alerts</h3>
                    <div className="space-y-4">
                        {mockPrediction.savingsAlerts.map((alert, index) => (
                            <div
                                key={index}
                                className={`p-3 rounded-lg ${alert.type === 'warning' ? 'bg-yellow-50 border border-yellow-200' : 'bg-green-50 border border-green-200'}`}
                            >
                                <div className="flex items-start">
                                    {alert.type === 'warning' ? (
                                        <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2 mt-0.5 flex-shrink-0" />
                                    ) : (
                                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                                    )}
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                                        {alert.savings > 0 && (
                                            <p className="text-sm text-green-700 font-medium">
                                                Potential savings: ₹{alert.savings}/month
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Monthly Trend Chart */}
            <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Bill Trend</h3>
                <MonthlyBillChart data={mockPrediction.monthlyTrend} />
            </div>

            {/* Personalized Tips */}
            <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Energy Saving Tips</h3>
                <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
                    {mockPrediction.tips.map((tip, index) => (
                        <li key={index} className="flex items-start">
                            <Lightbulb className="w-4 h-4 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
                            {tip}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default BillPrediction;

import React, { useEffect, useState } from 'react';
import { Lightbulb, Zap, Thermometer, Clock, DollarSign, Leaf } from 'lucide-react';
import { energyAPI } from '../../services/api';

const EnergyTips = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [personalized, setPersonalized] = useState(null);

  useEffect(() => {
    const fetchTips = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        const userId = storedUser ? JSON.parse(storedUser).household_id : undefined;
        const res = await energyAPI.getPersonalizedTips(userId ? { user_id: userId } : {});
        setPersonalized(res.data);
      } catch (e) {
        setError('Failed to load personalized tips');
      } finally {
        setLoading(false);
      }
    };
    fetchTips();
  }, []);

  const tips = [
    {
      category: 'Heating & Cooling',
      icon: Thermometer,
      tips: [
        'Set your thermostat to 78°F in summer and 68°F in winter',
        'Use ceiling fans to feel 4°F cooler without lowering AC',
        'Seal windows and doors to prevent air leaks',
        'Service your HVAC system annually for optimal efficiency'
      ]
    },
    {
      category: 'Lighting',
      icon: Lightbulb,
      tips: [
        'Switch to LED bulbs - they use 75% less energy',
        'Use natural light during daytime hours',
        'Install motion sensors in rarely used rooms',
        'Choose ENERGY STAR certified lighting products'
      ]
    },
    {
      category: 'Appliances',
      icon: Zap,
      tips: [
        'Run dishwasher and laundry during off-peak hours',
        'Clean refrigerator coils every 6 months',
        'Use cold water for laundry when possible',
        'Unplug electronics when not in use (phantom load)'
      ]
    },
    {
      category: 'Behavioral',
      icon: Clock,
      tips: [
        'Turn off lights when leaving rooms',
        'Use power strips for entertainment centers',
        'Take shorter showers to reduce water heating',
        'Cook with smaller appliances when possible'
      ]
    },
    {
      category: 'Financial',
      icon: DollarSign,
      tips: [
        'Invest in energy-efficient appliances with rebates',
        'Consider time-of-use rate plans',
        'Look for federal and state tax credits',
        'Schedule energy audit for personalized recommendations'
      ]
    },
    {
      category: 'Environmental',
      icon: Leaf,
      tips: [
        'Plant shade trees near windows',
        'Use window treatments to control heat gain',
        'Install solar panels for renewable energy',
        'Consider a smart home energy management system'
      ]
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-neutral-50">Energy Saving Tips</h1>
        <p className="text-gray-600 dark:text-neutral-300">
          Personalized recommendations to reduce your energy consumption
        </p>
      </div>

      {/* Category Tips Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tips.map((category, index) => {
          const IconComponent = category.icon;
          return (
            <div
              key={index}
              className="card p-4 shadow-md border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg"
            >
              <div className="flex items-center mb-4">
                <div className="bg-primary-100 dark:bg-primary-900 p-2 rounded-lg">
                  <IconComponent className="w-6 h-6 text-primary-600 dark:text-primary-300" />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900 dark:text-neutral-50">{category.category}</h3>
              </div>

              <ul className="space-y-3">
                {category.tips.map((tip, tipIndex) => (
                  <li key={tipIndex} className="flex items-start">
                    <div className="bg-green-100 dark:bg-green-800 p-1 rounded-full mt-0.5 mr-2">
                      <div className="w-1.5 h-1.5 bg-green-500 dark:bg-green-400 rounded-full"></div>
                    </div>
                    <span className="text-sm text-gray-700 dark:text-neutral-300">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Personalized Recommendations */}
      <div className="card p-4 shadow-md border border-gray-200 dark:border-neutral-700 rounded-lg bg-gradient-to-r from-primary-50 to-blue-50 dark:from-neutral-800 dark:to-neutral-900">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-neutral-50 mb-4">💡 Personalized Recommendations for You</h3>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-2 animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-neutral-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-neutral-700 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 dark:bg-neutral-700 rounded w-2/3"></div>
          </div>
        )}

        {/* Error */}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {/* Data */}
        {personalized && (
          <div className="space-y-3">
            <p className="text-sm text-gray-700 dark:text-neutral-300">
              Tariff: ₹{personalized.tariff_inr_per_kwh}/kWh · Estimated cost this period: ₹{personalized.summary?.estimated_cost || 'N/A'}
            </p>
            <ul className="space-y-2 text-sm">
              {personalized.tips.map((t, i) => (
                <li key={i} className="flex items-start">
                  <span className="text-green-500 dark:text-green-400 mr-2">•</span>
                  <span>
                    <span className="font-medium">{t.title}:</span> {t.detail}
                    {typeof t.estimated_savings_inr === 'number' && (
                      <span className="text-green-700 dark:text-green-400 ml-2">
                        (Save ~₹{t.estimated_savings_inr}/week)
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnergyTips;

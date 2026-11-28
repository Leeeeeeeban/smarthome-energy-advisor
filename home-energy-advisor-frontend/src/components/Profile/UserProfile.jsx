import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { energyAPI } from '../../services/api';
import { User, Home, Mail, Calendar, Users, Square } from 'lucide-react';

const UserProfile = () => {
  const { user } = useAuth();
  const [householdData, setHouseholdData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHouseholdData = async () => {
      try {
        const response = await energyAPI.getHouseholds();
        // Get the first household as sample data
        if (response.data.households.length > 0) {
          setHouseholdData(response.data.households[0]);
        }
      } catch (error) {
        console.error('Error fetching household data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHouseholdData();
  }, []);

  // Mock household data for an urban Indian household
  const mockHousehold = {
    household_id: "HH_IN_1001",
    building_type: "Apartment",
    square_footage: 1200,
    year_built: 2015,
    bedrooms: 3,
    occupants: 4,
    location: "Pune, Maharashtra",
    energy_efficiency_score: 65, // Good efficiency
    estimated_daily_usage: 8.5, // kWh/day
    estimated_monthly_usage: 255, // kWh/month
    high_usage_appliances: [
      { name: "AC", avg_kWh: 3.0 },
      { name: "Water Heater", avg_kWh: 1.5 },
      { name: "Refrigerator", avg_kWh: 1.2 },
      { name: "Lighting & Fans", avg_kWh: 2.0 },
    ],
  };

  const efficiencyLevel = mockHousehold.energy_efficiency_score >= 80 ? 'Excellent' :
                          mockHousehold.energy_efficiency_score >= 60 ? 'Good' :
                          mockHousehold.energy_efficiency_score >= 40 ? 'Average' : 'Needs Improvement';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile & Household</h1>
        <p className="text-gray-600">Your energy profile and household information</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Profile */}
        <div className="card lg:col-span-1">
          <div className="text-center">
            <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-primary-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">{user?.email}</h2>
            <p className="text-gray-600">Energy User</p>
            
            <div className="mt-6 space-y-3">
              <div className="flex items-center text-gray-600">
                <Mail className="w-4 h-4 mr-2" />
                <span className="text-sm">{user?.email}</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Calendar className="w-4 h-4 mr-2" />
                <span className="text-sm">Member since {new Date().getFullYear()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Household Information */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Household Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center">
                <Home className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Building Type</p>
                  <p className="font-medium">{mockHousehold.building_type}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <Square className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Square Footage</p>
                  <p className="font-medium">{mockHousehold.square_footage} sq ft</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <Calendar className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Year Built</p>
                  <p className="font-medium">{mockHousehold.year_built}</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center">
                <Users className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Occupants</p>
                  <p className="font-medium">{mockHousehold.occupants} people</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <Home className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Bedrooms</p>
                  <p className="font-medium">{mockHousehold.bedrooms}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <Home className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-medium">{mockHousehold.location}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Efficiency Score */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Energy Efficiency</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="relative inline-block">
              <svg className="w-32 h-32" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#eee"
                  strokeWidth="3"
                />
                <path
                  d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="3"
                  strokeDasharray={`${mockHousehold.energy_efficiency_score}, 100`}
                />
                <text x="18" y="20.5" textAnchor="middle" fill="#0ea5e9" fontSize="8" fontWeight="bold">
                  {mockHousehold.energy_efficiency_score}%
                </text>
              </svg>
            </div>
            <p className="text-lg font-semibold mt-2">{efficiencyLevel}</p>
          </div>
          
          <div className="md:col-span-2">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600">Estimated Daily Usage</p>
                <p className="text-xl font-bold">{mockHousehold.estimated_daily_usage} kWh/day</p>
                <p className="text-sm text-gray-600">
                  Estimated monthly usage: {mockHousehold.estimated_monthly_usage} kWh
                </p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">Compared to similar homes</p>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                  <div 
                    className="bg-green-500 h-2 rounded-full" 
                    style={{ width: `${mockHousehold.energy_efficiency_score}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  You're more efficient than {Math.round(mockHousehold.energy_efficiency_score * 0.65)}% of similar homes
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Appliance Usage Summary */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Appliance Usage Summary</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Appliance</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Avg Daily Usage (kWh)</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">% of Daily Usage</th>
              </tr>
            </thead>
            <tbody>
              {mockHousehold.high_usage_appliances.map((appliance) => (
                <tr key={appliance.name}>
                  <td className="px-4 py-2 text-sm">{appliance.name}</td>
                  <td className="px-4 py-2 text-sm">{appliance.avg_kWh}</td>
                  <td className="px-4 py-2 text-sm">
                    {((appliance.avg_kWh / mockHousehold.estimated_daily_usage) * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-gray-600 mt-2">
          This summary shows which appliances consume the most energy in your household.
        </p>
      </div>
    </div>
  );
};

export default UserProfile;

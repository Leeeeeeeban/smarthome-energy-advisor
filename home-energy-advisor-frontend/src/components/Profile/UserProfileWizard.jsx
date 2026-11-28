import React, { useMemo, useState } from 'react';
import { MapPin, Users, Fan, Snowflake, Sun, Tv, Lightbulb, Battery, ChevronLeft, ChevronRight, CheckCircle2, Package } from 'lucide-react';

// UserProfileWizard.jsx - multi-step household setup wizard
const UserProfileWizard = () => {
  const [step, setStep] = useState(1);
  const [householdData, setHouseholdData] = useState({
    city: '',
    provider: '',
    occupants: 1,
    appliances: {
      fans: 2,
      acUnits: 0,
      refrigerators: 1,
      washingMachines: 1,
      tvs: 1,
      lights: 6,
      solarPanels: 0,
      batteries: 0,
    },
  });

  const totalSteps = 3;
  const progressPct = useMemo(() => Math.round((step / totalSteps) * 100), [step]);

  const canGoNext = useMemo(() => {
    if (step !== 1) return true;
    return Boolean(householdData.city && householdData.provider && householdData.occupants > 0);
  }, [step, householdData]);

  const cityOptions = [
    { value: 'Mumbai', label: 'Mumbai' },
    { value: 'Delhi', label: 'Delhi' },
    { value: 'Bengaluru', label: 'Bengaluru' },
    { value: 'Pune', label: 'Pune' },
    { value: 'Chennai', label: 'Chennai' },
  ];

  const providerOptions = [
    { value: 'Adani Electricity', label: 'Adani Electricity' },
    { value: 'Tata Power', label: 'Tata Power' },
    { value: 'BESCOM', label: 'BESCOM' },
    { value: 'MSEDCL', label: 'MSEDCL' },
  ];

  // Placeholder for fetching cities/providers
  // useEffect(() => {
  //   async function fetchMetadata() {
  //     const cities = await api.get('/api/cities');
  //     const providers = await api.get('/api/providers');
  //   }
  //   fetchMetadata();
  // }, []);

  const updateAppliance = (key, delta) => {
    setHouseholdData((prev) => {
      const next = Math.max(0, (prev.appliances[key] || 0) + delta);
      return { ...prev, appliances: { ...prev.appliances, [key]: next } };
    });
  };

  const StepperControl = ({ value, onIncrement, onDecrement, min = 0, max = 99 }) => (
    <div className="flex items-center space-x-2">
      <button
        type="button"
        className="btn-secondary px-3 py-1"
        onClick={() => onDecrement?.()}
        disabled={value <= min}
      >
        -
      </button>
      <div className="w-12 text-center font-medium">{value}</div>
      <button
        type="button"
        className="btn-primary px-3 py-1"
        onClick={() => onIncrement?.()}
        disabled={value >= max}
      >
        +
      </button>
    </div>
  );

  const ApplianceCard = ({ icon: Icon, label, value, onInc, onDec }) => (
    <div className="p-4 border rounded-lg bg-white/80 shadow-sm flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="p-2 rounded-md bg-primary-50 text-primary-600">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-lg font-semibold">{value}</p>
        </div>
      </div>
      <StepperControl value={value} onIncrement={onInc} onDecrement={onDec} />
    </div>
  );

  const goNext = () => setStep((s) => Math.min(totalSteps, s + 1));
  const goBack = () => setStep((s) => Math.max(1, s - 1));

  return (
    <div className="card max-w-3xl mx-auto">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm text-gray-600">Setup Progress</p>
          <p className="text-sm font-medium text-gray-900">{progressPct}%</p>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Step content */}
      {step === 1 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Welcome! Let's Set Up Your Home</h2>
          <p className="text-sm text-gray-600 mb-6">Tell us where you live and who lives with you.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <select
                  className="input-field pl-9 w-full"
                  value={householdData.city}
                  onChange={(e) => setHouseholdData((p) => ({ ...p, city: e.target.value }))}
                >
                  <option value="">Select city</option>
                  {cityOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Electricity Provider</label>
              <div className="relative">
                <PlugIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <select
                  className="input-field pl-9 w-full"
                  value={householdData.provider}
                  onChange={(e) => setHouseholdData((p) => ({ ...p, provider: e.target.value }))}
                >
                  <option value="">Select provider</option>
                  {providerOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of People</label>
              <div className="flex items-center input-field">
                <Users className="w-4 h-4 text-gray-400 mr-2" />
                <StepperControl
                  value={householdData.occupants}
                  onIncrement={() => setHouseholdData((p) => ({ ...p, occupants: Math.min(20, p.occupants + 1) }))}
                  onDecrement={() => setHouseholdData((p) => ({ ...p, occupants: Math.max(1, p.occupants - 1) }))}
                  min={1}
                  max={20}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <button className="btn-secondary flex items-center" onClick={goBack} disabled>
              <ChevronLeft className="w-4 h-4 mr-1" /> Back
            </button>
            <button className="btn-primary flex items-center" onClick={goNext} disabled={!canGoNext}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Tell us about your appliances</h2>
          <p className="text-sm text-gray-600 mb-6">Use the steppers to set counts.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <ApplianceCard icon={Fan} label="Fans" value={householdData.appliances.fans} onInc={() => updateAppliance('fans', 1)} onDec={() => updateAppliance('fans', -1)} />
            <ApplianceCard icon={Snowflake} label="A/C Units" value={householdData.appliances.acUnits} onInc={() => updateAppliance('acUnits', 1)} onDec={() => updateAppliance('acUnits', -1)} />
            <ApplianceCard icon={Package} label="Refrigerators" value={householdData.appliances.refrigerators} onInc={() => updateAppliance('refrigerators', 1)} onDec={() => updateAppliance('refrigerators', -1)} />
            <ApplianceCard icon={Package} label="Washing Machines" value={householdData.appliances.washingMachines} onInc={() => updateAppliance('washingMachines', 1)} onDec={() => updateAppliance('washingMachines', -1)} />
            <ApplianceCard icon={Tv} label="TVs" value={householdData.appliances.tvs} onInc={() => updateAppliance('tvs', 1)} onDec={() => updateAppliance('tvs', -1)} />
            <ApplianceCard icon={Lightbulb} label="Lights" value={householdData.appliances.lights} onInc={() => updateAppliance('lights', 1)} onDec={() => updateAppliance('lights', -1)} />
            <ApplianceCard icon={Sun} label="Solar Panels" value={householdData.appliances.solarPanels} onInc={() => updateAppliance('solarPanels', 1)} onDec={() => updateAppliance('solarPanels', -1)} />
            <ApplianceCard icon={Battery} label="Batteries" value={householdData.appliances.batteries} onInc={() => updateAppliance('batteries', 1)} onDec={() => updateAppliance('batteries', -1)} />
          </div>

          <div className="flex justify-between mt-6">
            <button className="btn-secondary flex items-center" onClick={goBack}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Back
            </button>
            <button className="btn-primary flex items-center" onClick={goNext}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Does this look right?</h2>
          <p className="text-sm text-gray-600 mb-6">Review and confirm your details.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg bg-white/80">
              <p className="text-sm text-gray-600">City</p>
              <p className="font-semibold">{householdData.city || '-'}</p>
            </div>
            <div className="p-4 border rounded-lg bg-white/80">
              <p className="text-sm text-gray-600">Provider</p>
              <p className="font-semibold">{householdData.provider || '-'}</p>
            </div>
            <div className="p-4 border rounded-lg bg-white/80">
              <p className="text-sm text-gray-600">Occupants</p>
              <p className="font-semibold">{householdData.occupants}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(householdData.appliances).map(([key, value]) => (
              <div key={key} className="p-4 border rounded-lg bg-white/80">
                <p className="text-sm text-gray-600">{key}</p>
                <p className="font-semibold">{value}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-between mt-6">
            <button className="btn-secondary flex items-center" onClick={goBack}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Back
            </button>
            <button
              className="btn-primary flex items-center"
              onClick={() => alert('Profile saved!')}
            >
              <CheckCircle2 className="w-4 h-4 mr-1" /> Save Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const PlugIcon = (props) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 7V3" />
    <path d="M15 7V3" />
    <path d="M12 9v12" />
    <path d="M8 13h8" />
  </svg>
);

export default UserProfileWizard;

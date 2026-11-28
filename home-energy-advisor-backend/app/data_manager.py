import pandas as pd
import os

class DataManager:
    _instance = None
    _energy_data = None
    _bill_data = None
    _households = set()

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(DataManager, cls).__new__(cls)
            cls._instance._load_data()
        return cls._instance

    def _load_data(self):
        """Loads the energy and electricity bill datasets."""
        
        # Look for CSV files in the project root directory
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        energy_data_path = os.path.join(base_dir, 'energy_data.csv')
        secondary_data_path = os.path.join(base_dir, 'electricity_bill_dataset.csv')

        try:
            # Load the energy data
            self._energy_data = pd.read_csv(energy_data_path)
            
            # Load the electricity bill data
            self._bill_data = pd.read_csv(secondary_data_path)

        except FileNotFoundError as e:
            raise RuntimeError(f"Data file not found: {e}. Make sure both CSV files are in the project root directory.")

        # --- Preprocess Energy Data ---
        self._energy_data['timestamp'] = pd.to_datetime(self._energy_data['timestamp'])
        self._energy_data['household_id'] = self._energy_data['household_id'].astype('int16')
        self._energy_data['energy_consumption_kWh'] = self._energy_data['energy_consumption_kWh'].astype('float32')
        self._energy_data.set_index('timestamp', inplace=True)
        
        # Normalize to native Python ints to avoid numpy dtypes leaking into JWT/JSON
        self._households = set(int(h) for h in self._energy_data['household_id'].unique())
        print("✅ Energy and bill data loaded successfully.")

    def get_available_households(self):
        """Returns a set of all unique household IDs from the energy data."""
        return self._households

    def get_data_for_household(self, household_id):
        """Retrieves all energy data for a specific household."""
        try:
            household_id_int = int(household_id)
        except Exception:
            return None
        if household_id_int not in self._households:
            return None
        return self._energy_data[self._energy_data['household_id'] == household_id_int]
        
    def get_bill_data(self):
        """Returns the entire electricity bill dataset."""
        return self._bill_data

# Create a singleton instance that can be imported
data_manager = DataManager()

# Example of how to use the updated DataManager
if __name__ == "__main__":
    try:
        # You can still get data for a specific household from the energy dataset
        household_10_data = data_manager.get_data_for_household(10)
        if household_10_data is not None:
            print("\nEnergy data for household 10:")
            print(household_10_data.head())
        
        # And you can now also get the bill dataset
        bill_data = data_manager.get_bill_data()
        print("\nElectricity bill data:")
        print(bill_data.head())

    except RuntimeError as e:
        print(f"An error occurred: {e}")
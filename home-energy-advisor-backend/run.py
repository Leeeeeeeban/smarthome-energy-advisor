import os
import sys
from app import create_app

def main():
    try:
        print("🔧 Initializing Home Energy Advisor Backend...")

        # Ensure required CSV files are present in backend root
        csv_files = ['energy_data.csv', 'electricity_bill_dataset.csv']
        missing = [f for f in csv_files if not os.path.exists(f)]
        if missing:
            print("❌ ERROR: Missing required CSV files:")
            for f in missing:
                print(f"   - {f}")
            print("📂 Current directory:", os.getcwd())
            return False

        app = create_app()

        port = int(os.environ.get('PORT', 5000))
        host = os.environ.get('HOST', '127.0.0.1')
        debug = os.environ.get('FLASK_DEBUG', '1') in ['1', 'true', 'True']

        print("🚀 Starting Flask on", f"http://{host}:{port}")
        app.run(host=host, port=port, debug=debug, threaded=True)
        return True
    except Exception as e:
        print(f"❌ Failed to start: {e}")
        return False

if __name__ == '__main__':
    ok = main()
    if not ok:
        sys.exit(1)


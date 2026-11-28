import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from groq import Groq
import pandas as pd
from datetime import datetime
from typing import Dict, List
import logging
try:
    import firebase_admin
    from firebase_admin import credentials, auth as fb_auth
except Exception:
    firebase_admin = None
    fb_auth = None
from flask import request
from functools import wraps
import requests

def _ensure_firebase_initialized() -> bool:
    if firebase_admin is None:
        return False
    try:
        # Initialize once (uses default credentials if available)
        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        return True
    except Exception:
        return False

def verify_firebase_token(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({"msg": "Missing token"}), 401
        id_token = auth_header.split(' ')[1]
        if not _ensure_firebase_initialized() or fb_auth is None:
            return jsonify({"msg": "Auth not configured"}), 501
        try:
            decoded = fb_auth.verify_id_token(id_token)
            request.firebase_user = decoded
        except Exception:
            return jsonify({"msg": "Invalid token"}), 401
        return f(*args, **kwargs)
    return wrapper

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()
groq_api_key = os.getenv("GROQ_API_KEY")
if not groq_api_key:
    raise ValueError("GROQ_API_KEY not found in .env. Set GROQ_API_KEY to your gsk_... key.")

groq_client = Groq(api_key=groq_api_key)

def create_app():
    app = Flask(__name__)
    # Enable CORS for API and Auth (include local dev and deployed hosting domains)
    CORS(app, resources={
        r"/api/*": {"origins": [
            "http://localhost:3001",
            "http://localhost:5001",
            "http://localhost:5173",
            "https://energyadvisoragent.web.app",
            "https://energyadvisoragent.firebaseapp.com",
        ]},
        r"/auth/*": {"origins": [
            "http://localhost:3001",
            "http://localhost:5001",
            "http://localhost:5173",
            "https://energyadvisoragent.web.app",
            "https://energyadvisoragent.firebaseapp.com",
        ]},
    })

    # Configure JWT from Config (absolute import so it works outside a package context)
    try:
        from config import Config
        app.config.from_object(Config)
        JWTManager(app)
    except Exception as e:
        logger.warning(f"JWT init warning: {e}")

    # Initialize bcrypt used in models
    try:
        from .models import bcrypt as models_bcrypt
        models_bcrypt.init_app(app)
    except Exception as e:
        logger.warning(f"Bcrypt init warning: {e}")

    # AI-related classes and functions
    class AIQuery:
        def __init__(self, user_id: str, query: str):
            self.user_id = user_id
            self.query = query

    class AIResponse:
        def __init__(self, response: str, suggestions: List[str]):
            self.response = response
            self.suggestions = suggestions

    def load_energy_data():
        return pd.read_csv("energy_data.csv")

    def load_bill_data():
        return pd.read_csv("electricity_bill_dataset.csv")

    def get_recent_usage(user_id: str, days: int = 7, df_energy: pd.DataFrame = None) -> pd.DataFrame:
        if df_energy is None:
            df_energy = load_energy_data()
        df_energy['timestamp'] = pd.to_datetime(df_energy['timestamp'], format='%Y-%m-%d %H:%M:%S')
        # Ensure user_id is treated as an integer for filtering
        usage = df_energy[df_energy['household_id'] == int(user_id)].sort_values('timestamp', ascending=False).head(days * 24 * 12)
        return usage

    def get_tariff_rate(city: str = "Mumbai", month: int = datetime.now().month, df_bill: pd.DataFrame = None) -> float:
        if df_bill is None:
            df_bill = load_bill_data()
        filtered = df_bill[(df_bill['City'] == city) & (df_bill['Month'] == month)]
        if filtered.empty:
            logger.warning(f"No tariff data for {city} in month {month}. Using average tariff.")
            return df_bill['TariffRate'].mean()
        return filtered['TariffRate'].mean()

    def analyze_patterns(df_usage: pd.DataFrame) -> Dict:
        if df_usage.empty:
            return {
                "data_points": [],
                "total_kwh": 0,
                "future_kwh": 0,
                "top_appliance": "N/A",
                "average_daily": 0,
                "estimated_cost": "₹0.00",
                "predicted_cost": "₹0.00"
            }

        total_kwh = df_usage['energy_consumption_kWh'].sum()
        future_kwh = df_usage['future_consumption_kWh'].sum()
        # This is a placeholder logic for appliance breakdown.
        # A real model would be needed for accurate distribution.
        appliance_totals = {
            "AC": total_kwh * 0.4,
            "Refrigerator": total_kwh * 0.2,
            "Lights": total_kwh * 0.15,
            "Dishwasher": total_kwh * 0.1,
            "Other": total_kwh * 0.15
        }
        top_app = max(appliance_totals, key=appliance_totals.get)
        avg_daily = total_kwh / (len(df_usage) / (24 * 12)) if len(df_usage) > 0 else 0
        tariff = get_tariff_rate()
        cost = total_kwh * tariff
        predicted_cost = future_kwh * tariff

        data_points = df_usage[['timestamp', 'energy_consumption_kWh', 'future_consumption_kWh']].to_dict('records')

        return {
            "data_points": data_points,
            "total_kwh": total_kwh,
            "future_kwh": future_kwh,
            "top_appliance": f"{top_app} ({appliance_totals[top_app]:.2f} kWh)",
            "average_daily": avg_daily,
            "estimated_cost": f"₹{cost:.2f}",
            "predicted_cost": f"₹{predicted_cost:.2f}"
        }

    def prepare_prompt(user_id: str, query: str) -> str:
        df_usage = get_recent_usage(user_id)
        analysis = analyze_patterns(df_usage)
        tariff = get_tariff_rate()

        base_prompt = f"""
        You are a helpful home energy advisor. Use this data to provide personalized, concise advice (under 200 words).
        Recent usage: Total {analysis['total_kwh']:.2f} kWh, Estimated cost: {analysis['estimated_cost']}.
        Predicted future usage: {analysis['future_kwh']:.2f} kWh, Predicted cost: {analysis['predicted_cost']}.
        Top appliance: {analysis['top_appliance']}.
        Tariff: ₹{tariff:.2f}/kWh (peak: 12-8pm, off-peak: 8pm-12am).
        Weather: Assume mild (29°C avg, customize later).
        User query: {query}
        Respond conversationally, explain simply, and provide 2-3 actionable tips in bullet points.
        Estimate potential savings in Rupees (e.g., ₹100/month) for each tip.
        If asked about bill prediction, use the predicted cost data.
        """

        if "why" in query.lower() and "high" in query.lower():
            return base_prompt + "\nExplain reasons for high bill based on data or suggest checking older data if usage is low."
        elif "when" in query.lower() and "run" in query.lower():
            return base_prompt + "\nSuggest optimal appliance run times based on tariff."
        elif "save" in query.lower() or "prediction" in query.lower():
            return base_prompt + "\nProvide 3-5 tips to reduce energy costs or predict future bills."
        return base_prompt + "\nGive general energy-saving advice."

    def generate_response(prompt: str) -> str:
        try:
            completion = groq_client.chat.completions.create(
                model=app.config.get('GROQ_MODEL', 'llama-3.1-8b-instant'),
                messages=[
                    {"role": "system", "content": "You are a helpful home energy advisor."},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.4,
            )
            return completion.choices[0].message.content
        except Exception as e:
            logger.error(f"Groq API error: {str(e)}")
            return f"Error: {str(e)}"


    

    # API endpoints
    @app.route('/api/chat', methods=['POST'])
    def chat_api():
        data = request.get_json()
        user_id = data.get('user_id', '1')
        query = data.get('query', '')
        
        if not query:
            return jsonify({"error": "Query is required"}), 400

        prompt = prepare_prompt(user_id, query)
        raw_response = generate_response(prompt)
        suggestions = [line.strip() for line in raw_response.split("\n") if line.strip().startswith(("- ", "* "))]
        
        response = {
            "response": raw_response,
            "suggestions": [s[2:] for s in suggestions]
        }
        return jsonify(response)

    @app.route('/api/bill-prediction', methods=['GET'])
    def bill_prediction():
        try:
            df_energy = load_energy_data()
            user_id = request.args.get('user_id', '1')
            df_usage = get_recent_usage(user_id, df_energy=df_energy)
            analysis = analyze_patterns(df_usage)
            tariff = get_tariff_rate()

            prediction = {
                "data_points": analysis["data_points"],
                "current_usage_kwh": analysis["total_kwh"],
                "predicted_usage_kwh": analysis["future_kwh"],
                "estimated_cost": analysis["estimated_cost"],
                "predicted_cost": analysis["predicted_cost"],
                "tariff_rate": f"₹{tariff:.2f}/kWh",
                "top_appliance": analysis["top_appliance"]
            }
            return jsonify(prediction), 200
        except Exception as e:
            logger.error(f"Bill prediction error: {str(e)}")
            return jsonify({"error": str(e)}), 500

    @app.route('/api/bill-data', methods=['GET'])
    def bill_data():
        try:
            df = load_bill_data()
            return jsonify({"bill_data": df.to_dict(orient='records')})
        except Exception as e:
            logger.error(f"Bill data error: {str(e)}")
            return jsonify({"error": str(e)}), 500

    @app.route('/api/personalized-tips', methods=['GET'])
    def personalized_tips():
        try:
            user_id = request.args.get('user_id', '1')
            city = request.args.get('city', 'Mumbai')
            df_energy = load_energy_data()
            df_bill = load_bill_data()

            # Recent usage
            usage = get_recent_usage(user_id, days=7, df_energy=df_energy)
            analysis = analyze_patterns(usage)
            tariff = get_tariff_rate(city=city, df_bill=df_bill)

            # Simple rule-based tips using analysis
            tips = []
            peak_ratio = 0.0
            if not usage.empty:
                # Approximate peak hours 12-20
                usage['hour'] = pd.to_datetime(usage['timestamp']).dt.hour
                peak = usage[(usage['hour'] >= 12) & (usage['hour'] < 20)]['energy_consumption_kWh'].sum()
                total = usage['energy_consumption_kWh'].sum() or 1.0
                peak_ratio = peak / total

            if peak_ratio > 0.4:
                tips.append({
                    "title": "Shift peak usage",
                    "detail": "Move heavy appliance usage after 8 PM to reduce peak tariffs.",
                    "estimated_savings_inr": round(analysis['total_kwh'] * tariff * 0.1, 2),
                })

            if analysis['average_daily'] > 20:
                tips.append({
                    "title": "Reduce daily base load",
                    "detail": "Audit always-on devices and switch to power strips to cut phantom loads.",
                    "estimated_savings_inr": round(analysis['average_daily'] * tariff * 0.05, 2),
                })

            tips.append({
                "title": "LED lighting",
                "detail": "Replace incandescent bulbs with LEDs to save energy every day.",
                "estimated_savings_inr": 200.0,
            })

            return jsonify({
                "user_id": user_id,
                "tariff_inr_per_kwh": round(tariff, 2),
                "summary": analysis,
                "tips": tips,
            })
        except Exception as e:
            logger.error(f"Personalized tips error: {str(e)}")
            return jsonify({"error": str(e)}), 500

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({"status": "healthy"}), 200

    # Use real auth blueprint endpoints
    try:
        from .auth import auth_bp
        app.register_blueprint(auth_bp, url_prefix='/auth')
    except Exception as e:
        logger.error(f"Failed to register auth blueprint: {str(e)}")

    @app.route('/api/energy-data', methods=['GET'])
    def energy_data():
        df = load_energy_data()

        # Optional filters
        user_id = request.args.get('user_id', default=None, type=str)
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')

        # Ensure timestamp is datetime
        df['timestamp'] = pd.to_datetime(df['timestamp'], format='%Y-%m-%d %H:%M:%S')
        df_sorted = df.sort_values('timestamp')

        if user_id is not None:
            try:
                uid = int(user_id)
                df_sorted = df_sorted[df_sorted['household_id'] == uid]
            except ValueError:
                return jsonify({"error": "user_id must be an integer"}), 400

        if start_date and end_date:
            try:
                mask = (df_sorted['timestamp'] >= pd.to_datetime(start_date)) & (df_sorted['timestamp'] <= pd.to_datetime(end_date))
                df_sorted = df_sorted.loc[mask]
            except Exception as e:
                return jsonify({"error": f"Invalid date format. Use YYYY-MM-DD. {str(e)}"}), 400

        # Minimal stats and return structure for frontend
        records = df_sorted.to_dict(orient='records')
        total_kwh = float(df_sorted['energy_consumption_kWh'].sum()) if not df_sorted.empty else 0.0

        return jsonify({
            "energy_data": records,
            "total_records": len(records),
            "total_consumption_kWh": round(total_kwh, 2)
        })

    @app.route('/api/households', methods=['GET'])
    def households():
        try:
            df = load_energy_data()
            unique_households = df['household_id'].unique().tolist()
            return jsonify({"households": unique_households}), 200
        except Exception as e:
            logger.error(f"Households error: {str(e)}")
            return jsonify({"error": str(e)}), 500

    @app.route('/api/dashboard-summary', methods=['GET'])
    def dashboard_summary():
        try:
            df_energy = load_energy_data()
            df_energy['timestamp'] = pd.to_datetime(df_energy['timestamp'], format='%Y-%m-%d %H:%M:%S')
            df_energy = df_energy.sort_values('timestamp')

            # Optional user filter
            user_id = request.args.get('user_id', default=None, type=str)
            if user_id is not None:
                try:
                    uid = int(user_id)
                    df_energy = df_energy[df_energy['household_id'] == uid]
                except ValueError:
                    return jsonify({"error": "user_id must be an integer"}), 400

            if df_energy.empty:
                return jsonify({"message": "No data available"}), 404

            df_energy = df_energy.set_index('timestamp')

            total_consumption = df_energy['energy_consumption_kWh'].sum()
            daily_avg = df_energy['energy_consumption_kWh'].resample('D').sum().mean()
            # Compute averages over recent windows to avoid identical values
            last_90_days = df_energy.last('90D') if hasattr(df_energy, 'last') else df_energy
            weekly_series = last_90_days['energy_consumption_kWh'].resample('W').sum()
            monthly_series = last_90_days['energy_consumption_kWh'].resample('MS').sum()
            weekly_avg = weekly_series.mean()
            monthly_avg = monthly_series.mean()

            recent_data = df_energy.tail(24 * 7)  # last 7 days assuming hourly rows
            recent_consumption = recent_data['energy_consumption_kWh'].sum() if not recent_data.empty else 0

            trend_percentage = 0.0
            if len(df_energy) > 48:
                recent_24h = df_energy.tail(24)['energy_consumption_kWh'].sum()
                previous_24h = df_energy.tail(48).head(24)['energy_consumption_kWh'].sum()
                trend_percentage = ((recent_24h - previous_24h) / previous_24h * 100) if previous_24h > 0 else 0.0

            result = {
                "household_id": int(user_id) if user_id is not None else None,
                "summary": {
                    "total_consumption_kWh": round(float(total_consumption), 2),
                    "daily_average_kWh": round(float(daily_avg) if pd.notna(daily_avg) else 0.0, 2),
                    "weekly_average_kWh": round(float(weekly_avg) if pd.notna(weekly_avg) else 0.0, 2),
                    "monthly_average_kWh": round(float(monthly_avg) if pd.notna(monthly_avg) else 0.0, 2),
                    "recent_7_days_kWh": round(float(recent_consumption), 2),
                    "trend_24h_percentage": round(float(trend_percentage), 2)
                },
                "data_availability": {
                    "total_data_points": int(len(df_energy)),
                    "date_range": {
                        "start": df_energy.index.min().isoformat(),
                        "end": df_energy.index.max().isoformat()
                    }
                }
            }

            return jsonify(result), 200
        except Exception as e:
            logger.error(f"Dashboard summary error: {str(e)}")
            return jsonify({"error": str(e)}), 500

    return app


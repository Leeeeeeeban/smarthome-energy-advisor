from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from .data_manager import data_manager
import pandas as pd
from datetime import datetime

api_bp = Blueprint('api_bp', __name__)

@api_bp.route('/health', methods=['GET'])
def health_check():
    """Simple health check endpoint."""
    return jsonify({
        "status": "healthy", 
        "message": "Home Energy Advisor API is running",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0"
    }), 200

@api_bp.route('/energy-data', methods=['GET'])
@jwt_required()
def get_energy_data():
    """API endpoint to serve the user's energy data with date filtering."""
    try:
        current_user = get_jwt_identity()
        household_id = current_user['household_id']
        
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')

        df = data_manager.get_data_for_household(household_id)
        if df is None or df.empty:
            return jsonify({"msg": "No data found for your household"}), 404

        # --- Date Filtering Logic ---
        if start_date and end_date:
            try:
                # Create a date range filter
                mask = (df.index >= start_date) & (df.index <= end_date)
                df = df.loc[mask]
                
                if df.empty:
                    return jsonify({"msg": "No data found for the specified date range"}), 404
                    
            except Exception as e:
                return jsonify({"msg": f"Invalid date format. Use YYYY-MM-DD. Error: {str(e)}"}), 400

        # Format data for frontend consumption
        # Resample to hourly for cleaner charts, but you can adjust this (e.g., 'D' for daily)
        df_resampled = df['energy_consumption_kWh'].resample('h').sum().reset_index()
        
        # --- Data Serving Logic ---
        result = {
            "household_id": household_id,
            "data_points": len(df_resampled),
            "date_range": {
                "start": df.index.min().isoformat() if not df.empty else None,
                "end": df.index.max().isoformat() if not df.empty else None
            },
            "timeseries_data": df_resampled.to_dict(orient='records'),
            "statistics": {
                "total_consumption_kWh": round(df['energy_consumption_kWh'].sum(), 2),
                "average_daily_consumption_kWh": round(df['energy_consumption_kWh'].resample('D').sum().mean(), 2),
                "peak_consumption_kWh": round(df['energy_consumption_kWh'].max(), 2),
                "minimum_consumption_kWh": round(df['energy_consumption_kWh'].min(), 2)
            }
        }

        return jsonify(result)
        
    except Exception as e:
        return jsonify({"msg": f"Error retrieving energy data: {str(e)}"}), 500

@api_bp.route('/bill-data', methods=['GET'])
@jwt_required()
def get_bill_data():
    """API endpoint to serve the electricity bill data."""
    try:
        bill_data = data_manager.get_bill_data()
        
        if bill_data is None or bill_data.empty:
            return jsonify({"msg": "No bill data available"}), 404
        
        # Get query parameters for filtering
        city = request.args.get('city')
        company = request.args.get('company')
        limit = request.args.get('limit', type=int)
        
        # Apply filters if provided
        filtered_data = bill_data.copy()
        
        if city:
            filtered_data = filtered_data[filtered_data['City'].str.contains(city, case=False, na=False)]
        
        if company:
            filtered_data = filtered_data[filtered_data['Company'].str.contains(company, case=False, na=False)]
        
        if limit and limit > 0:
            filtered_data = filtered_data.head(limit)
        
        # Convert to dict format for JSON response
        result = {
            "bill_data": filtered_data.to_dict(orient='records'),
            "total_records": len(filtered_data),
            "filters_applied": {
                "city": city,
                "company": company,
                "limit": limit
            },
            "available_cities": sorted(bill_data['City'].dropna().unique().tolist()) if 'City' in bill_data.columns else [],
            "available_companies": sorted(bill_data['Company'].dropna().unique().tolist()) if 'Company' in bill_data.columns else []
        }
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({"msg": f"Error retrieving bill data: {str(e)}"}), 500

@api_bp.route('/dashboard-summary', methods=['GET'])
@jwt_required()
def get_dashboard_summary():
    """API endpoint to get summary data for dashboard."""
    try:
        current_user = get_jwt_identity()
        household_id = current_user['household_id']
        
        # Get energy data
        df = data_manager.get_data_for_household(household_id)
        if df is None or df.empty:
            return jsonify({"msg": "No data found for your household"}), 404
        
        # Calculate summary statistics
        total_consumption = df['energy_consumption_kWh'].sum()
        daily_avg = df['energy_consumption_kWh'].resample('D').sum().mean()
        weekly_avg = df['energy_consumption_kWh'].resample('W').sum().mean()
        monthly_avg = df['energy_consumption_kWh'].resample('ME').sum().mean()
        
        # Get recent data (last 7 days)
        recent_data = df.tail(168)  # Assuming hourly data, 7 days = 168 hours
        recent_consumption = recent_data['energy_consumption_kWh'].sum()
        
        # Calculate trends
        if len(df) > 24:  # Need at least 24 hours of data
            recent_24h = df.tail(24)['energy_consumption_kWh'].sum()
            previous_24h = df.tail(48).head(24)['energy_consumption_kWh'].sum()
            trend_percentage = ((recent_24h - previous_24h) / previous_24h * 100) if previous_24h > 0 else 0
        else:
            trend_percentage = 0
        
        result = {
            "household_id": household_id,
            "summary": {
                "total_consumption_kWh": round(total_consumption, 2),
                "daily_average_kWh": round(daily_avg, 2),
                "weekly_average_kWh": round(weekly_avg, 2),
                "monthly_average_kWh": round(monthly_avg, 2),
                "recent_7_days_kWh": round(recent_consumption, 2),
                "trend_24h_percentage": round(trend_percentage, 2)
            },
            "data_availability": {
                "total_data_points": len(df),
                "date_range": {
                    "start": df.index.min().isoformat(),
                    "end": df.index.max().isoformat()
                }
            }
        }
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({"msg": f"Error generating dashboard summary: {str(e)}"}), 500

@api_bp.route('/households', methods=['GET'])
def get_available_households():
    """API endpoint to get all available household IDs (for admin/testing purposes)."""
    try:
        households = list(data_manager.get_available_households())
        return jsonify({
            "available_households": sorted(households),
            "total_households": len(households)
        })
    except Exception as e:
        return jsonify({"msg": f"Error retrieving households: {str(e)}"}), 500
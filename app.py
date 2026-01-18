from flask import Flask, render_template, jsonify
import pandas as pd
import os

app = Flask(__name__)

# Helper function to load processed data
def get_dashboard_data():
    try:
        # Load core files
        trends_df = pd.read_csv('processed/monthly_global_trends.csv')
        countries_df = pd.read_csv('processed/country_summaries.csv')
        
        # Load new specialized files (if exist)
        season_data = []
        if os.path.exists('processed/seasonality.csv'):
            season_data = pd.read_csv('processed/seasonality.csv').to_dict(orient='records')
            
        regional_data = []
        if os.path.exists('processed/regional_dist.csv'):
            regional_data = pd.read_csv('processed/regional_dist.csv').to_dict(orient='records')
        
        # Format trends for JSON
        trends_data = trends_df.to_dict(orient='records')
        
        # Calculate key metrics
        latest_avg_temp = trends_df['T2M'].iloc[-1]
        prev_avg_temp = trends_df['T2M'].iloc[-12] if len(trends_df) > 12 else trends_df['T2M'].iloc[0]
        temp_change = ((latest_avg_temp - prev_avg_temp) / prev_avg_temp) * 100
        
        metrics = {
            "avg_temp": round(latest_avg_temp, 1),
            "temp_change": round(temp_change, 2),
            "max_precip": round(trends_df['PRECTOTCORR'].max(), 1),
            "avg_humidity": round(trends_df['RH2M'].mean(), 1),
            "avg_wind": round(trends_df['WS2M'].mean(), 1)
        }
        
        # Top 10 hottest countries
        top_countries = countries_df.nlargest(10, 'T2M')[['Country', 'T2M']].to_dict(orient='records')
        
        return {
            "trends": trends_data,
            "metrics": metrics,
            "top_countries": top_countries,
            "seasonality": season_data,
            "regional_dist": regional_data
        }
    except Exception as e:
        print(f"Data loading error: {e}")
        return None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/about')
def about():
    try:
        # Load the small sample file instead of the 1.6GB file
        df_head = pd.read_csv('weather_data_sample.csv', nrows=10)
        table_html = df_head.to_html(classes='data-table', index=False)
        return render_template('about.html', dataset_table=table_html)
    except Exception as e:
        print(f"Error loading head: {e}")
        return render_template('about.html', dataset_table="<p>Data preview unavailable.</p>")

@app.route('/api/data')
def api_data():
    data = get_dashboard_data()
    if data:
        return jsonify(data)
    else:
        return jsonify({"error": "Data not ready yet. Please ensure preprocess.py has finished."}), 500

if __name__ == '__main__':
    # Ensure processed directory exists
    if not os.path.exists('processed'):
        print("WARNING: 'processed' directory not found. Run preprocess.py first!")
    app.run(debug=True, port=5000)

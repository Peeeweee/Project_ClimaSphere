import pandas as pd
import numpy as np
import os

def preprocess_weather_data(file_path):
    print("Reading dataset (this may take a minute due to file size)...")
    
    # Use chunking to handle large file efficiently
    chunksize = 100000
    
    cols_to_use = ['Date', 'T2M', 'RH2M', 'PRECTOTCORR', 'WS2M', 'Country', 'Latitude']
    
    try:
        reader = pd.read_csv(file_path, usecols=cols_to_use, chunksize=chunksize)
        
        global_trends_list = []
        country_rankings_list = []
        zone_counts_list = []
        
        def get_zone(lat):
            if abs(lat) < 23.5: return 'Tropical'
            if abs(lat) < 66.5: return 'Temperate'
            return 'Polar'
        
        for i, chunk in enumerate(reader):
            # Convert Date to datetime for processing
            chunk['Date_dt'] = pd.to_datetime(chunk['Date'], format='%Y%m%d')
            
            # Global daily averages
            daily_avg = chunk.groupby('Date_dt').agg({
                'T2M': 'mean',
                'RH2M': 'mean',
                'PRECTOTCORR': 'mean', # Mean precip for global trend
                'WS2M': 'mean'
            }).reset_index()
            global_trends_list.append(daily_avg)
            
            # Country summary
            country_summary = chunk.groupby('Country').agg({
                'T2M': 'mean',
                'PRECTOTCORR': 'sum'
            }).reset_index()
            country_rankings_list.append(country_summary)

            # Zone categorization for Donut Chart
            chunk['Zone'] = chunk['Latitude'].apply(get_zone)
            # Count "Heat Events" (e.g. T2M > 30)
            hot_events = chunk[chunk['T2M'] > 30].groupby('Zone').size().reset_index(name='Count')
            zone_counts_list.append(hot_events)
            
            if i % 5 == 0:
                print(f"Processed { (i+1)*chunksize } rows...")

        # Final aggregation
        print("Finalizing global trends...")
        final_global = pd.concat(global_trends_list).groupby('Date_dt').mean().reset_index()
        final_global.rename(columns={'Date_dt': 'Date'}, inplace=True)
        
        # Resample to monthly
        final_global.set_index('Date', inplace=True)
        monthly_global = final_global.resample('M').mean().reset_index()
        
        # Calculate Anomalies for Scatter Plot
        g_avg = monthly_global['T2M'].mean()
        g_std = monthly_global['T2M'].std()
        monthly_global['Anomaly'] = 'Normal'
        monthly_global.loc[monthly_global['T2M'] > g_avg + 1.2 * g_std, 'Anomaly'] = 'Hot'
        monthly_global.loc[monthly_global['T2M'] < g_avg - 1.2 * g_std, 'Anomaly'] = 'Cold'

        print("Generating Seasonality Data...")
        # Historical Monthly Avg vs Current Year Monthly Avg
        monthly_global['Month'] = monthly_global['Date'].dt.month
        monthly_hist = monthly_global.groupby('Month')['T2M'].mean().reset_index(name='Historical_Avg')
        latest_year = monthly_global['Date'].dt.year.max()
        monthly_curr = monthly_global[monthly_global['Date'].dt.year == latest_year].groupby('Month')['T2M'].mean().reset_index(name='Current_Avg')
        seasonality = pd.merge(monthly_hist, monthly_curr, on='Month')
        
        print("Finalizing country rankings...")
        final_countries = pd.concat(country_rankings_list).groupby('Country').mean().reset_index()

        print("Finalizing regional distribution...")
        final_zones = pd.concat(zone_counts_list).groupby('Zone').sum().reset_index()
        
        # Save to small files
        if not os.path.exists('processed'):
            os.makedirs('processed')
            
        monthly_global.to_csv('processed/monthly_global_trends.csv', index=False)
        final_countries.to_csv('processed/country_summaries.csv', index=False)
        seasonality.to_csv('processed/seasonality.csv', index=False)
        final_zones.to_csv('processed/regional_dist.csv', index=False)
        
        print("Preprocessing complete! Files updated in 'processed/' folder.")
        
    except Exception as e:
        print(f"Error during preprocessing: {e}")

if __name__ == "__main__":
    file_path = 'weather_data_all_locations.csv'
    preprocess_weather_data(file_path)

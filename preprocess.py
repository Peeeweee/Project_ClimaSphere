import pandas as pd
import numpy as np
import os

def preprocess_weather_data(file_path):
    print("Reading dataset (this may take a minute due to file size)...")
    
    # Use chunking to handle large file efficiently
    chunksize = 100000
    aggregated_data = []
    
    # We'll aggregate by Date to show global trends
    # And by Country to show regional comparisons
    
    cols_to_use = ['Date', 'T2M', 'RH2M', 'PRECTOTCORR', 'WS2M', 'Country']
    
    try:
        reader = pd.read_csv(file_path, usecols=cols_to_use, chunksize=chunksize)
        
        global_trends = []
        country_rankings = []
        
        for i, chunk in enumerate(reader):
            # Convert Date to datetime for processing
            chunk['Date'] = pd.to_datetime(chunk['Date'], format='%Y%m%d')
            
            # Global daily averages
            daily_avg = chunk.groupby('Date').agg({
                'T2M': 'mean',
                'RH2M': 'mean',
                'PRECTOTCORR': 'sum',
                'WS2M': 'mean'
            }).reset_index()
            global_trends.append(daily_avg)
            
            # Country summary
            country_summary = chunk.groupby('Country').agg({
                'T2M': 'mean',
                'PRECTOTCORR': 'sum'
            }).reset_index()
            country_rankings.append(country_summary)
            
            if i % 5 == 0:
                print(f"Processed { (i+1)*chunksize } rows...")

        # Final aggregation
        print("Finalizing global trends...")
        final_global = pd.concat(global_trends).groupby('Date').mean().reset_index()
        # Resample to monthly to keep it lightweight for the dashboard
        final_global.set_index('Date', inplace=True)
        monthly_global = final_global.resample('M').mean().reset_index()
        
        print("Finalizing country rankings...")
        final_countries = pd.concat(country_rankings).groupby('Country').mean().reset_index()
        
        # Save to small files
        if not os.path.exists('processed'):
            os.makedirs('processed')
            
        monthly_global.to_csv('processed/monthly_global_trends.csv', index=False)
        final_countries.to_csv('processed/country_summaries.csv', index=False)
        
        print("Preprocessing complete! Files saved in 'processed/' folder.")
        
    except Exception as e:
        print(f"Error during preprocessing: {e}")

if __name__ == "__main__":
    file_path = 'weather_data_all_locations.csv'
    preprocess_weather_data(file_path)

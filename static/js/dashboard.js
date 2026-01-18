let dashboardData = null;

document.addEventListener('DOMContentLoaded', function () {
    console.log("Dashboard initialized...");
    fetchData();
    setupEventListeners();
});

function setupEventListeners() {
    // Metric filter logic
    document.getElementById('metric-filter').addEventListener('change', function (e) {
        if (!dashboardData) return;
        renderMainChart(dashboardData.trends, e.target.value);
    });

    // Country search logic
    document.getElementById('country-search').addEventListener('input', function (e) {
        if (!dashboardData) return;
        const searchTerm = e.target.value.toUpperCase();
        const filteredHotspots = dashboardData.top_countries.filter(c =>
            c.Country.includes(searchTerm)
        );
        renderHotspots(filteredHotspots.length ? filteredHotspots : dashboardData.top_countries);
    });
}

async function fetchData() {
    try {
        const response = await fetch('/api/data');
        dashboardData = await response.json();

        if (dashboardData.error) {
            console.error(dashboardData.error);
            showError("Data not ready. Please ensure preprocessing is complete.");
            return;
        }

        updateMetrics(dashboardData.metrics);
        renderMainChart(dashboardData.trends);
        renderSeasonality(dashboardData.seasonality);
        renderAnomalies(dashboardData.trends);
        renderHotspots(dashboardData.top_countries);
        renderRegionalDist(dashboardData.regional_dist);
        renderCorrelation(dashboardData.trends);

    } catch (error) {
        console.error("Error fetching dashboard data:", error);
    }
}

function updateMetrics(metrics) {
    document.getElementById('val-temp').innerText = `${metrics.avg_temp}°C`;
    document.getElementById('val-temp-change').innerText = `${metrics.temp_change > 0 ? '+' : ''}${metrics.temp_change}%`;
    document.getElementById('val-humidity').innerText = `${metrics.avg_humidity}%`;
    document.getElementById('val-precip').innerText = `${metrics.max_precip}mm`;
    document.getElementById('val-wind').innerText = `${metrics.avg_wind}m/s`;
}

const darkLayout = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: '#8c8c8c', family: 'Outfit, sans-serif' },
    margin: { t: 10, r: 10, b: 40, l: 40 },
    xaxis: { gridcolor: '#2a2a2a', zeroline: false },
    yaxis: { gridcolor: '#2a2a2a', zeroline: false }
};

const metricLabels = {
    'T2M': { color: '#a8f042', name: 'Temperature' },
    'RH2M': { color: '#42a8f0', name: 'Humidity' },
    'PRECTOTCORR': { color: '#ff9d42', name: 'Precipitation' },
    'WS2M': { color: '#ffffff', name: 'Wind Speed' }
};

function renderMainChart(trends, metric = 'T2M') {
    const dates = trends.map(d => d.Date);
    const values = trends.map(d => d[metric]);

    const trace = {
        x: dates,
        y: values,
        name: metricLabels[metric].name,
        type: 'scatter',
        mode: 'lines',
        line: { color: metricLabels[metric].color, width: 3, shape: 'spline' },
        fill: 'tozeroy',
        fillcolor: `${metricLabels[metric].color}11`
    };

    const layout = {
        ...darkLayout,
        yaxis: { ...darkLayout.yaxis, title: metricLabels[metric].name }
    };

    Plotly.newPlot('temp-main-chart', [trace], layout);
}

function renderSeasonality(seasonality) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const traceHist = {
        x: months,
        y: seasonality.map(d => d.Historical_Avg),
        name: '30yr Avg',
        type: 'bar',
        marker: { color: '#ffffff22' }
    };

    const traceCurr = {
        x: months,
        y: seasonality.map(d => d.Current_Avg),
        name: 'Current Year',
        type: 'bar',
        marker: { color: '#a8f042' }
    };

    const layout = {
        ...darkLayout,
        barmode: 'group',
        xaxis: { ...darkLayout.xaxis, type: 'category' },
        legend: { orientation: 'h', y: -0.2 }
    };

    Plotly.newPlot('seasonality-chart', [traceHist, traceCurr], layout);
}

function renderAnomalies(trends) {
    const hotPoints = trends.filter(d => d.Anomaly === 'Hot');
    const coldPoints = trends.filter(d => d.Anomaly === 'Cold');
    const normalPoints = trends.filter(d => d.Anomaly === 'Normal');

    const traceNormal = {
        x: normalPoints.map(d => d.Date),
        y: normalPoints.map(d => d.T2M),
        mode: 'markers',
        name: 'Normal',
        marker: { color: '#ffffff22', size: 6 }
    };

    const traceHot = {
        x: hotPoints.map(d => d.Date),
        y: hotPoints.map(d => d.T2M),
        mode: 'markers',
        name: 'Hot Anomaly',
        marker: { color: '#ff4242', size: 10, symbol: 'diamond' }
    };

    const traceCold = {
        x: coldPoints.map(d => d.Date),
        y: coldPoints.map(d => d.T2M),
        mode: 'markers',
        name: 'Cold Anomaly',
        marker: { color: '#42a8f0', size: 10, symbol: 'diamond' }
    };

    const layout = {
        ...darkLayout,
        xaxis: { ...darkLayout.xaxis, type: 'date' },
        legend: { orientation: 'h', y: -0.2 }
    };

    Plotly.newPlot('anomaly-chart', [traceNormal, traceHot, traceCold], layout);
}

function renderHotspots(countries) {
    const labels = countries.map(c => c.Country);
    const values = countries.map(c => c.T2M);

    const trace = {
        y: labels,
        x: values,
        type: 'bar',
        orientation: 'h',
        marker: { color: '#ff9d42' }
    };

    const layout = {
        ...darkLayout,
        xaxis: { ...darkLayout.xaxis, type: 'linear' },
        yaxis: { type: 'category' },
        margin: { l: 80, t: 10, r: 10, b: 40 }
    };
    Plotly.newPlot('hotspots-chart', [trace], layout);
}

function renderRegionalDist(zones) {
    const trace = {
        labels: zones.map(d => d.Zone),
        values: zones.map(d => d.Count),
        type: 'pie',
        hole: 0.6,
        marker: { colors: ['#ff9d42', '#a8f042', '#42a8f0'] },
        textinfo: 'label+percent'
    };

    const layout = {
        ...darkLayout,
        showlegend: false
    };

    Plotly.newPlot('regional-chart', [trace], layout);
}

function renderCorrelation(trends) {
    const trace = {
        x: trends.map(d => d.WS2M),
        y: trends.map(d => d.RH2M),
        mode: 'markers',
        type: 'scatter',
        marker: {
            color: trends.map(d => d.T2M),
            size: trends.map(d => d.PRECTOTCORR * 8 + 5),
            colorscale: 'Viridis',
            showscale: false
        },
        text: trends.map(d => `Temp: ${d.T2M.toFixed(1)}°C<br>Rain: ${d.PRECTOTCORR.toFixed(1)}mm`)
    };

    const layout = {
        ...darkLayout,
        xaxis: { ...darkLayout.xaxis, title: 'Wind Speed (m/s)', type: 'linear' },
        yaxis: { ...darkLayout.yaxis, title: 'Humidity (%)', type: 'linear' }
    };

    Plotly.newPlot('correlation-chart', [trace], layout);
}

// Handle resizing
window.addEventListener('resize', function () {
    const charts = document.querySelectorAll('.main-chart, .mini-chart, .bottom-chart');
    charts.forEach(chart => Plotly.Plots.resize(chart));
});

function showError(msg) {
    const main = document.querySelector('.main-content');
    const alert = document.createElement('div');
    alert.className = 'error-alert';
    alert.innerText = msg;
    main.prepend(alert);
}

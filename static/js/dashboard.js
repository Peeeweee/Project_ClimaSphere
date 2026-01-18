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
            showError("Data not ready. Still processing common trends...");
            return;
        }

        updateMetrics(dashboardData.metrics);
        renderMainChart(dashboardData.trends);
        renderHotspots(dashboardData.top_countries);
        renderBottomCharts(dashboardData.trends);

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
    margin: { t: 20, r: 20, b: 40, l: 40 },
    xaxis: { gridcolor: '#2a2a2a', zeroline: false },
    yaxis: { gridcolor: '#2a2a2a', zeroline: false }
};

function renderMainChart(trends, metric = 'T2M') {
    const dates = trends.map(d => d.Date);
    const values = trends.map(d => d[metric]);

    const labels = {
        'T2M': { color: '#a8f042', name: 'Temperature' },
        'RH2M': { color: '#42a8f0', name: 'Humidity' },
        'PRECTOTCORR': { color: '#ff9d42', name: 'Precipitation' },
        'WS2M': { color: '#ffffff', name: 'Wind Speed' }
    };

    const trace = {
        x: dates,
        y: values,
        name: labels[metric].name,
        type: 'scatter',
        mode: 'lines',
        line: { color: labels[metric].color, width: 3, shape: 'spline' },
        fill: 'tozeroy',
        fillcolor: `${labels[metric].color}11`
    };

    const layout = {
        ...darkLayout,
        yaxis: { ...darkLayout.yaxis, title: labels[metric].name }
    };

    Plotly.newPlot('temp-main-chart', [trace], layout);
}

function renderHotspots(countries) {
    const labels = countries.map(c => c.Country);
    const values = countries.map(c => c.T2M);

    const trace = {
        y: labels,
        x: values,
        type: 'bar',
        orientation: 'h',
        marker: { color: '#ff9d42', borderwidth: 0 }
    };

    const layout = {
        ...darkLayout,
        xaxis: { ...darkLayout.xaxis, type: 'linear' },
        yaxis: { type: 'category' },
        margin: { l: 100, t: 20, r: 20, b: 40 }
    };
    Plotly.newPlot('hotspots-chart', [trace], layout);
}

function renderBottomCharts(trends) {
    // Precipitation
    const precipTrace = {
        x: trends.map(d => d.Date),
        y: trends.map(d => d.PRECTOTCORR),
        type: 'bar',
        marker: { color: '#42a8f0' }
    };
    Plotly.newPlot('precip-chart', [precipTrace], darkLayout);

    // Humidity vs Wind
    const correlationTrace = {
        x: trends.map(d => d.WS2M),
        y: trends.map(d => d.RH2M),
        mode: 'markers',
        type: 'scatter',
        marker: { color: '#a8f042', size: 8, opacity: 0.6 }
    };
    Plotly.newPlot('correlation-chart', [correlationTrace], darkLayout);
}

// Handle resizing
window.addEventListener('resize', function () {
    const charts = document.querySelectorAll('.main-chart, .mini-chart, .bottom-chart');
    charts.forEach(chart => Plotly.Plots.resize(chart));
});

function showError(msg) {
    const main = document.querySelector('.main-content');
    const alert = document.createElement('div');
    alert.style.padding = '20px';
    alert.style.background = '#ff424222';
    alert.style.border = '1px solid #ff4242';
    alert.style.color = '#ff4242';
    alert.style.borderRadius = '12px';
    alert.style.marginBottom = '20px';
    alert.innerText = msg;
    main.prepend(alert);
}

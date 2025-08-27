import { useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './App.css';

interface CityOption {
  name: string;
  state?: string;
  country: string;
  latitude: number;
  longitude: number;
  display_name: string;
}

interface WeatherData {
  city: string;
  state?: string;
  country: string;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  timezone: string;
  hourly: {
    time: string[];
    temperature_2m: number[];
  };
}

function App() {
  const [city, setCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cityOptions, setCityOptions] = useState<CityOption[]>([]);
  const [showCitySelection, setShowCitySelection] = useState(false);

  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchCities = async () => {
    if (!city.trim()) {
      setError('Please enter a city name');
      return;
    }

    setLoading(true);
    setError(null);
    setWeatherData(null);
    setCityOptions([]);
    setShowCitySelection(false);


    try {
      const response = await axios.get(`http://localhost:8000/api/v1/cities?city=${encodeURIComponent(city.trim())}`);
      
      if (response.data.cities.length === 1) {
        // Only one city found, proceed directly to weather
        await fetchWeatherData(response.data.cities[0]);
      } else if (response.data.cities.length > 1) {
        // Multiple cities found, show selection
        setCityOptions(response.data.cities);
        setShowCitySelection(true);
      } else {
        setError('No cities found with that name');
      }
    } catch (err: any) {
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherData = async (cityOption: CityOption) => {
    setLoading(true);
    setError(null);
    setWeatherData(null);
    setShowCitySelection(false);


    try {
      const params: any = { 
        city: cityOption.name,
        latitude: cityOption.latitude,
        longitude: cityOption.longitude
      };
      
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await axios.get('http://localhost:8000/api/v1/weather', { params });
      setWeatherData(response.data);
    } catch (err: any) {
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      searchCities();
    }
  };

  const formatChartData = (weatherData: WeatherData) => {
    return weatherData.hourly.time.map((time, index) => ({
      time: new Date(time).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        hour12: false
      }),
      temperature: weatherData.hourly.temperature_2m[index]
    }));
  };

  const getTemperatureStats = (weatherData: WeatherData) => {
    const temps = weatherData.hourly.temperature_2m;
    const max = Math.max(...temps);
    const min = Math.min(...temps);
    const avg = temps.reduce((sum, temp) => sum + temp, 0) / temps.length;
    
    return { max: max.toFixed(1), min: min.toFixed(1), avg: avg.toFixed(1) };
  };

  const getLocationDisplay = (weatherData: WeatherData) => {
    if (weatherData.state) {
      return `${weatherData.city}, ${weatherData.state}, ${weatherData.country}`;
    }
    return `${weatherData.city}, ${weatherData.country}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            🌤️ Weather Explorer
          </h1>
          <p className="text-gray-600">
            Explore historical weather data for any city around the world
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-2">
                City Name
              </label>
              <input
                type="text"
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter city name..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={handleKeyPress}
              />
            </div>
            
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                id="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                id="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <button
                onClick={searchCities}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200"
              >
                {loading ? 'Searching...' : 'Search Cities'}
              </button>
            </div>
          </div>
          
          <div className="mt-3 text-xs text-gray-500">
            💡 Tip: Leave dates empty to use default historical range (last 6-12 days)
          </div>
        </div>

        {/* City Selection Modal */}
        {showCitySelection && cityOptions.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Multiple cities found for "{city}". Please select one:
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {cityOptions.map((cityOption, index) => (
                <button
                  key={index}
                  onClick={() => fetchWeatherData(cityOption)}
                  className="text-left p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors duration-200"
                >
                  <div className="font-medium text-gray-800">{cityOption.display_name}</div>
                  <div className="text-sm text-gray-500">
                    📍 {cityOption.latitude.toFixed(4)}, {cityOption.longitude.toFixed(4)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <div className="mt-2 text-sm text-red-700">{error}</div>
              </div>
            </div>
          </div>
        )}

        {/* Weather Data Display */}
        {weatherData && (
          <div className="space-y-6">
            {/* City Info Card */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">{getLocationDisplay(weatherData)}</h2>
                  <p className="text-gray-600">
                    📍 {weatherData.latitude.toFixed(4)}, {weatherData.longitude.toFixed(4)}
                  </p>
                  <p className="text-gray-600">
                    📅 {weatherData.start_date} to {weatherData.end_date}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-blue-600">
                    {getTemperatureStats(weatherData).avg}°C
                  </div>
                  <p className="text-sm text-gray-500">Average Temperature</p>
                </div>
              </div>
            </div>

            {/* Temperature Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-red-600">
                  {getTemperatureStats(weatherData).max}°C
                </div>
                <p className="text-red-700 font-medium">Highest</p>
              </div>
              
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-blue-600">
                  {getTemperatureStats(weatherData).avg}°C
                </div>
                <p className="text-blue-700 font-medium">Average</p>
              </div>
              
              <div className="bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-indigo-600">
                  {getTemperatureStats(weatherData).min}°C
                </div>
                <p className="text-indigo-700 font-medium">Lowest</p>
              </div>
            </div>

            {/* Temperature Chart */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Hourly Temperature Trend
              </h3>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formatChartData(weatherData)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="time" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      label={{ value: 'Temperature (°C)', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${value}°C`, 'Temperature']}
                      labelFormatter={(label) => `Time: ${label}`}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="temperature" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Fetching data...</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

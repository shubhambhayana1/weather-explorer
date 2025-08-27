# Stevens Blueprint Summer Developer Challenge 2025

This is the template for the Stevens Blueprint summer developer challenge.

There are two parts to this challenge:

## 1. Backend

- ✅ Create API using FastAPI in Python
- ✅ Expose an endpoint that takes a string containing a city as a query
- ✅ Use this query to find the coordinates from this [Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- ✅ Serve structured weather data from [Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api), which uses the coordinates from above as parameters
- ✅ Endpoint should GET `/api/v1/weather?city={city}`
- ✅ As a bonus, add parameters for start and end dates and pass that to the weather API
- ✅ Otherwise, just use static start and end dates
- ✅ Select temperature (you can do something like displaying hourly temperature on a graph, display high/low temp for the day, etc)
- ✅ Include appropriate error handling for cases such as unexpected inputs, internal errors, and missing cities

## 2. Frontend

- ✅ Create a React app with Typescript + Tailwind
- ✅ You are also encouraged to use a design library of your choice (Chakra, Headless, Shadcn, Ant Design, etc)
- ✅ Use Tailwind for all styling
- ✅ Allow users to input a city (as a string) and search
- ✅ As a bonus, you can also add a date range picker (keep in mind the API might be delayed by up to 5 days)
- ✅ Make all API calls to your backend with Axios
- ✅ Display the returned data in a structured format (can be a graph, grid card display, timeline, etc)
- ✅ As a bonus, allow users to input start and end dates

## 🚀 Project Features

### Backend Features
- **FastAPI REST API** with automatic OpenAPI documentation
- **Geocoding Integration** using Open-Meteo Geocoding API
- **Historical Weather Data** from Open-Meteo Historical Weather API
- **Flexible Date Ranges** - supports custom start/end dates or defaults to recent historical data
- **Comprehensive Error Handling** for API failures, invalid cities, and malformed responses
- **CORS Support** for frontend integration
- **Async HTTP Client** using httpx for optimal performance

### Frontend Features
- **Modern React 19** with TypeScript for type safety
- **Beautiful UI** with Tailwind CSS and custom styling
- **Interactive Charts** using Recharts library for temperature visualization
- **Responsive Design** that works on all device sizes
- **Date Range Picker** for custom historical data queries
- **Real-time Search** with Enter key support
- **Loading States** and error handling with user-friendly messages
- **Temperature Statistics** showing high, low, and average temperatures
- **Geographic Information** display with coordinates and timezone

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.8+ 
- Node.js 18+ and npm
- Git

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment (recommended):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the backend server:**
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

5. **Verify backend is running:**
   - API will be available at: http://localhost:8000
   - Interactive API docs at: http://localhost:8000/docs
   - Alternative docs at: http://localhost:8000/redoc

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   - Frontend will be available at: http://localhost:5173

## 📱 Usage

1. **Open the Weather Explorer** in your browser
2. **Enter a city name** (e.g., "New York", "London", "Tokyo")
3. **Optionally select custom dates** for historical weather data
4. **Click "Search Weather"** or press Enter
5. **View the results:**
   - City information and coordinates
   - Temperature statistics (high, low, average)
   - Interactive hourly temperature chart
   - Date range information

## 🔧 API Endpoints

### GET `/api/v1/weather`
Fetches historical weather data for a specified city.

**Query Parameters:**
- `city` (required): City name to search for
- `start_date` (optional): Start date in YYYY-MM-DD format
- `end_date` (optional): End date in YYYY-MM-DD format

**Example Request:**
```bash
curl "http://localhost:8000/api/v1/weather?city=New%20York&start_date=2024-01-01&end_date=2024-01-07"
```

**Response Format:**
```json
{
  "city": "New York",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "start_date": "2024-01-01",
  "end_date": "2024-01-07",
  "timezone": "America/New_York",
  "hourly": {
    "time": ["2024-01-01T00:00", "2024-01-01T01:00", ...],
    "temperature_2m": [2.5, 2.1, ...]
  }
}
```

## 🎨 Technologies Used

### Backend
- **FastAPI** - Modern, fast web framework for building APIs
- **Pydantic** - Data validation using Python type annotations
- **httpx** - Async HTTP client for external API calls
- **uvicorn** - ASGI server for running FastAPI applications

### Frontend
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe JavaScript development
- **Tailwind CSS** - Utility-first CSS framework
- **Recharts** - Composable charting library for React
- **Axios** - Promise-based HTTP client
- **Vite** - Fast build tool and dev server

## 🌟 Bonus Features Implemented

- ✅ **Custom Date Range Selection** - Users can pick specific start and end dates
- ✅ **Interactive Temperature Charts** - Beautiful line charts showing hourly temperature trends
- ✅ **Responsive Design** - Mobile-first approach with Tailwind CSS
- ✅ **Advanced Error Handling** - User-friendly error messages for various failure scenarios
- ✅ **Loading States** - Smooth user experience with loading indicators
- ✅ **Temperature Statistics** - High, low, and average temperature calculations
- ✅ **Modern UI/UX** - Clean, professional interface with hover effects and animations

## 🚦 Running the Complete Application

1. **Start the backend server** (in one terminal):
   ```bash
   cd backend
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Start the frontend server** (in another terminal):
   ```bash
   cd frontend
   npm run dev
   ```

3. **Open your browser** and navigate to http://localhost:5173

4. **Start exploring weather data** for cities around the world!

## 📝 Notes

- The weather API has a 5-day delay for historical data
- Default date range is set to the last 6-12 days for optimal data availability
- All temperature data is in Celsius
- The application includes comprehensive error handling for network issues and invalid inputs
- CORS is configured to allow frontend communication from localhost:5173

## 🤝 Contributing

This is a challenge project, but feel free to:
- Report bugs or issues
- Suggest improvements
- Fork and experiment with the code

## 📄 License

This project is part of the Stevens Blueprint Summer Developer Challenge 2025.

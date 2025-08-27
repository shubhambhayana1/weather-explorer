from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, timedelta
import httpx


class CityOption(BaseModel):
    """Represents a single possible city match from the geocoding API.

    Includes human-readable display_name plus coordinates for precise selection.
    """
    name: str
    state: Optional[str] = None
    country: str
    latitude: float
    longitude: float
    display_name: str


class HourlyWeather(BaseModel):
    """Structured hourly weather payload used by the frontend chart."""
    time: List[str]
    temperature_2m: List[float]


class WeatherResponse(BaseModel):
    """Top-level weather response returned by /api/v1/weather."""
    city: str
    state: Optional[str] = None
    country: str
    latitude: float
    longitude: float
    start_date: str
    end_date: str
    timezone: str
    hourly: HourlyWeather


class CitySearchResponse(BaseModel):
    """Response for /api/v1/cities, providing multiple disambiguation options."""
    cities: List[CityOption]
    message: str


app = FastAPI(
    title="Weather API",
    description="Historical weather data API for cities around the world",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get('/api/v1/cities', response_model=CitySearchResponse)
async def search_cities(
    city: str = Query(..., description="City name to search for")
):
    """
    Search for cities with the given name and return multiple matches.
    
    - Calls Open‑Meteo Geocoding API with a higher count to support disambiguation
    - Normalizes each match into a compact `CityOption` object
    """
    try:
        GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
        
        async with httpx.AsyncClient() as client:
            try:
                geo_res = await client.get(
                    GEOCODE_URL,
                    params={"name": city, "count": 10, "language": "en", "format": "json"},
                    timeout=10.0,
                )
                geo_res.raise_for_status()
            except httpx.HTTPError as e:
                raise HTTPException(status_code=502, detail=f"Geocoding API error: {str(e)}")
            except httpx.TimeoutException:
                raise HTTPException(status_code=504, detail="Geocoding API timeout")

            geo = geo_res.json()
            results = geo.get("results") or []
            
            if not results:
                raise HTTPException(status_code=404, detail=f"No cities found matching '{city}'")

            city_options = []
            for result in results:
                name = result.get("name", "")
                country = result.get("country", "")
                admin1 = result.get("admin1", "")  # State/Province
                latitude = result.get("latitude", 0)
                longitude = result.get("longitude", 0)
                
                # Create display name with state/country
                if admin1 and country:
                    display_name = f"{name}, {admin1}, {country}"
                elif country:
                    display_name = f"{name}, {country}"
                else:
                    display_name = name
                
                city_options.append(CityOption(
                    name=name,
                    state=admin1 if admin1 else None,
                    country=country,
                    latitude=latitude,
                    longitude=longitude,
                    display_name=display_name
                ))

            return CitySearchResponse(
                cities=city_options,
                message=f"Found {len(city_options)} cities matching '{city}'"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.get('/api/v1/weather', response_model=WeatherResponse)
async def fetch_weather_data(
    city: str = Query(..., description="City name to search for"),
    state: Optional[str] = Query(None, description="State/Province (optional)"),
    country: Optional[str] = Query(None, description="Country (optional)"),
    latitude: Optional[float] = Query(None, description="Latitude (if city not specified)"),
    longitude: Optional[float] = Query(None, description="Longitude (if city not specified)"),
    start_date: Optional[str] = Query(None, description="Start date in YYYY-MM-DD format"),
    end_date: Optional[str] = Query(None, description="End date in YYYY-MM-DD format")
):
    """
    Fetch historical weather data for a specified city or coordinates.
    
    Flow:
    1) Determine (lat, lon) either from params or via geocoding (with optional state/country match)
    2) Choose date range (defaults to a safe historical window to avoid archive lag)
    3) Query Open‑Meteo Archive for hourly temperature_2m
    4) Filter out null readings and align arrays before returning a typed response
    """
    try:
        # Use provided coordinates or geocode the city
        if latitude is not None and longitude is not None:
            lat, lon = latitude, longitude
            city_name = f"Location ({latitude:.4f}, {longitude:.4f})"
            country_name = "Unknown"
            state_name = None
        else:
            # Geocode the city with optional state/country
            GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
            
            # Build search parameters
            search_params = {"name": city, "count": 10, "language": "en", "format": "json"}
            
            async with httpx.AsyncClient() as client:
                try:
                    geo_res = await client.get(GEOCODE_URL, params=search_params, timeout=10.0)
                    geo_res.raise_for_status()
                except httpx.HTTPError as e:
                    raise HTTPException(status_code=502, detail=f"Geocoding API error: {str(e)}")
                except httpx.TimeoutException:
                    raise HTTPException(status_code=504, detail="Geocoding API timeout")

                geo = geo_res.json()
                results = geo.get("results") or []
                
                if not results:
                    raise HTTPException(status_code=404, detail=f"City '{city}' not found.")

                # Find the best match based on state/country if provided
                best_match = None
                if state or country:
                    for result in results:
                        result_state = result.get("admin1", "")
                        result_country = result.get("country", "")
                        
                        # Check if this result matches the specified state/country
                        state_match = not state or result_state.lower() == state.lower()
                        country_match = not country or result_country.lower() == country.lower()
                        
                        if state_match and country_match:
                            best_match = result
                            break
                    
                    if not best_match:
                        # If no exact match, use the first result but warn about ambiguity
                        best_match = results[0]
                        if len(results) > 1:
                            # Log that we're using the first match due to ambiguity
                            pass
                else:
                    # No state/country specified, use the first (most relevant) result
                    best_match = results[0]

                city_name = best_match["name"]
                country_name = best_match.get("country", "Unknown")
                state_name = best_match.get("admin1")
                lat = best_match["latitude"]
                lon = best_match["longitude"]

        # Use provided dates or default to recent historical window
        if start_date and end_date:
            # Validate date format
            try:
                date.fromisoformat(start_date)
                date.fromisoformat(end_date)
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
        else:
            # Use a safe default historical window (archive data lags a few days)
            end_date = (date.today() - timedelta(days=6)).isoformat()
            start_date = (date.today() - timedelta(days=12)).isoformat()

        ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"

        async with httpx.AsyncClient() as client:
            try:
                wx_res = await client.get(
                    ARCHIVE_URL,
                    params={
                        "latitude": lat,
                        "longitude": lon,
                        "start_date": start_date,
                        "end_date": end_date,
                        "hourly": "temperature_2m",
                        "timezone": "auto",
                    },
                    timeout=20.0,
                )
                wx_res.raise_for_status()
            except httpx.HTTPError as e:
                raise HTTPException(status_code=502, detail=f"Weather API error: {str(e)}")
            except httpx.TimeoutException:
                raise HTTPException(status_code=504, detail="Weather API timeout")

            wx = wx_res.json()
            hourly = wx.get("hourly") or {}
            if "time" not in hourly or "temperature_2m" not in hourly:
                raise HTTPException(status_code=502, detail="Malformed response from weather API.")

            # Filter out any null temperatures and keep arrays aligned
            times: List[str] = hourly.get("time", [])
            temps_raw = hourly.get("temperature_2m", [])
            filtered_pairs = [(t, temp) for t, temp in zip(times, temps_raw) if temp is not None]
            if not filtered_pairs:
                raise HTTPException(status_code=502, detail="No valid temperature data available for the requested period.")
            filtered_times = [t for t, _ in filtered_pairs]
            filtered_temps = [float(temp) for _, temp in filtered_pairs]

        # Return structured response
        return WeatherResponse(
            city=city_name,
            state=state_name,
            country=country_name,
            latitude=float(wx.get("latitude", lat)),
            longitude=float(wx.get("longitude", lon)),
            start_date=start_date,
            end_date=end_date,
            timezone=wx.get("timezone", "auto"),
            hourly=HourlyWeather(
                time=filtered_times,
                temperature_2m=filtered_temps,
            ),
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "Weather API",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "city_search": "/api/v1/cities?city={city_name}",
            "weather": "/api/v1/weather?city={city_name}&state={state}&country={country}"
        }
    }


@app.get("/health")
async def health_check():
    """Simple liveness check used by the frontend and for local testing."""
    return {"status": "healthy", "timestamp": date.today().isoformat()}
    
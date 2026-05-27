// All map operations use OpenStreetMap — no API key needed

// Convert address string → { lat, lon } using Nominatim (free OSM geocoder)
export const geocodeAddress = async (address) => {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&countrycodes=in&limit=1`;
  const res  = await fetch(url, {
    headers: { 'Accept-Language': 'en' }
  });
  const data = await res.json();
  if (!data.length) throw new Error('Address not found');
  return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
};

// Convert coordinates → human-readable address (reverse geocoding)
export const reverseGeocode = async (lat, lon) => {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
  const res  = await fetch(url, {
    headers: { 'Accept-Language': 'en' }
  });
  const data = await res.json();
  return data.display_name || 'Unknown location';
};

// Get user's current location from browser
export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
};

// Search places by query (for autocomplete input)
export const searchPlaces = async (query) => {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&countrycodes=in&limit=5`;
  const res  = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  return res.json(); // returns array of place results
};

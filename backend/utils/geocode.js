// Nominatim (OSM) geocoding — completely free, no API key

// Convert address → [lon, lat] for MongoDB 2dsphere
const geocodeAddress = async (address) => {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&countrycodes=in&limit=1`;

  const res  = await fetch(url, {
    headers: {
      'Accept-Language': 'en',
      'User-Agent': 'FixIt-App/1.0' // Nominatim requires a User-Agent
    }
  });

  const data = await res.json();
  if (!data.length) throw new Error(`Could not geocode address: ${address}`);

  return {
    type:        'Point',
    coordinates: [parseFloat(data[0].lon), parseFloat(data[0].lat)], // GeoJSON: [lon, lat]
    address:     data[0].display_name
  };
};

// Find providers within radius using MongoDB $geoNear (no external API needed)
// Usage: pass user's [lon, lat] and radius in metres
const buildNearbyQuery = (lon, lat, radiusMetres = 10000) => ({
  location: {
    $near: {
      $geometry:    { type: 'Point', coordinates: [lon, lat] },
      $maxDistance: radiusMetres,
    }
  }
});

module.exports = { geocodeAddress, buildNearbyQuery };

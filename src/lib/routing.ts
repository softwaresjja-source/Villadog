export interface RoutingResult {
  validAddress: boolean;
  estimatedTotalTimeMinutes: number; // Preparation (15) + Travel Time
  addressDetails?: string;
}

const RESTAURANT_COORDS = "-75.875373,8.761009"; // Longitude, Latitude for Montería Cl 60
const PREPARATION_TIME_MINS = 15;

export async function calculateDeliveryTime(address: string): Promise<RoutingResult> {
  const searchQuery = encodeURIComponent(`${address}, Montería, Córdoba, Colombia`);
  
  try {
    const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${searchQuery}&format=jsonv2&limit=1`, {
      headers: {
        'User-Agent': 'VillaDog-App/1.0'
      }
    });

    if (!geoRes.ok) {
       // if API blocked based on limit, don't punish the user
       return { validAddress: true, estimatedTotalTimeMinutes: PREPARATION_TIME_MINS + 20 };
    }

    const geoData = await geoRes.json();

    if (!geoData || geoData.length === 0) {
      return { validAddress: false, estimatedTotalTimeMinutes: 0 };
    }

    const { lon, lat, display_name, addresstype } = geoData[0];
    
    // If they typed total garbage and Nominatim defaulted strictly to pulling only the word "Montería",
    // the address type comes back as 'city' or 'county'. A real street is 'road', 'residential', 'house', etc.
    if (addresstype === "city" || addresstype === "county" || addresstype === "state") {
        return { validAddress: false, estimatedTotalTimeMinutes: 0 };
    }

    // Call OSRM public engine
    const osrmRes = await fetch(`https://router.project-osrm.org/route/v1/driving/${RESTAURANT_COORDS};${lon},${lat}?overview=false`);
    let travelTimeMins = 20; 
    
    if (osrmRes.ok) {
        const osrmData = await osrmRes.json();
        if (osrmData.code === "Ok" && osrmData.routes.length > 0) {
            travelTimeMins = Math.ceil(osrmData.routes[0].duration / 60);
        }
    }

    // To account for extreme outlier durations (due to OSRM mapping limits) let's cap it or ensure absolute minimum
    if (travelTimeMins < 5) travelTimeMins = 5; 
    if (travelTimeMins > 60) travelTimeMins = 60;

    return {
      validAddress: true,
      estimatedTotalTimeMinutes: PREPARATION_TIME_MINS + travelTimeMins,
      addressDetails: display_name
    };
  } catch (error) {
    console.warn("Routing Engine Interruption:", error);
    // Don't block order just because the third-party geolocation is down
    return { validAddress: true, estimatedTotalTimeMinutes: PREPARATION_TIME_MINS + 20 };
  }
}

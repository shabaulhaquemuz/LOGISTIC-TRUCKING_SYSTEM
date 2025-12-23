from geopy.geocoders import Nominatim
from geopy.distance import geodesic

# Create geocoder (OSM)
geolocator = Nominatim(user_agent="logistics_eta_system")

def get_coordinates(address: str):
    """
    Convert address string to (lat, lon)
    """
    location = geolocator.geocode(address)
    if not location:
        return None
    return (location.latitude, location.longitude)


def calculate_distance_km(pickup_address: str, delivery_address: str) -> float:
    """
    Calculate distance in KM between pickup & delivery addresses
    """
    pickup_coords = get_coordinates(pickup_address)
    delivery_coords = get_coordinates(delivery_address)

    if not pickup_coords or not delivery_coords:
        raise ValueError("Unable to geocode one or both addresses")

    distance_km = geodesic(pickup_coords, delivery_coords).kilometers
    return round(distance_km, 2)

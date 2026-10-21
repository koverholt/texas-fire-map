import json
import os
from datetime import datetime
from zoneinfo import ZoneInfo

import requests
from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

TIMEZONE = ZoneInfo("America/Chicago")
URL = (
    "https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/"
    "IMSR_Incident_Locations_Most_Recent_View/FeatureServer/0/query"
    "?outFields=*&where=1%3D1&f=geojson"
)


def convert_to_iso8601(datetime_str):
    if not datetime_str or not isinstance(datetime_str, str):
        return ""
    try:
        dt = datetime.strptime(datetime_str.strip(), "%m/%d/%Y %I:%M:%S %p")
        return dt.date().isoformat()
    except (ValueError, TypeError):
        return ""


def get_fire_incidents():
    response = requests.get(URL, timeout=10)
    response.raise_for_status()
    data = response.json()

    features = data.get("features")
    if not isinstance(features, list):
        raise ValueError("Missing features list in upstream GeoJSON response")

    fire_incidents = []
    for feature in features:
        if not isinstance(feature, dict):
            continue
        props = feature.get("properties") or {}
        incident_id = props.get("incident_id") or ""
        if not isinstance(incident_id, str) or not incident_id.startswith("TX-"):
            continue

        geom = feature.get("geometry") or {}
        coords = geom.get("coordinates") or []
        if len(coords) < 2 or coords[0] is None or coords[1] is None:
            continue

        try:
            area = int(round(float(props.get("size") or 0)))
        except (ValueError, TypeError):
            area = 0

        fire_incidents.append(
            {
                "latitude": float(coords[1]),
                "longitude": float(coords[0]),
                "fire_name": (props.get("fire_name") or "Unnamed Fire").strip(),
                "fire_number": incident_id.strip(),
                "area": area,
                "report_date": convert_to_iso8601(
                    props.get("IrwinFireDiscoveryDateTime")
                ),
            }
        )

    fire_incidents.sort(key=lambda item: item["area"], reverse=True)

    num_fire_incidents = len(fire_incidents)
    total_fire_area = sum(item["area"] for item in fire_incidents)
    formatted_fire_area = f"{total_fire_area:,}"

    return fire_incidents, num_fire_incidents, total_fire_area, formatted_fire_area


@app.route("/")
def index():
    try:
        (
            fire_incidents,
            num_fire_incidents,
            total_fire_area,
            formatted_fire_area,
        ) = get_fire_incidents()
    except (requests.RequestException, ValueError, KeyError, TypeError) as exc:
        print(f"Error fetching fire incident data: {exc}")
        return jsonify({"error": "Failed to fetch upstream fire data"}), 502

    fetch_date = datetime.now(TIMEZONE).date()

    result = {
        "fire_incidents": json.dumps(fire_incidents),
        "num_fire_incidents": num_fire_incidents,
        "total_fire_area": total_fire_area,
        "formatted_fire_area": formatted_fire_area,
        "fetch_date": fetch_date.strftime("%B %-d, %Y"),
    }

    return jsonify(result)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))

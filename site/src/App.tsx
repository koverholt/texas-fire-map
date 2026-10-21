import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface FireIncident {
  fire_name: string;
  fire_number?: string;
  latitude: number;
  longitude: number;
  area: number;
  report_date: string;
}

interface ApiResponse {
  fire_incidents: string;
  num_fire_incidents: number;
  total_fire_area: number;
  formatted_fire_area: string;
  fetch_date: string;
}

const MAPBOX_PUBLIC_TOKEN = [
  'pk',
  'eyJ1Ijoia292ZXJob2x0IiwiYSI6ImNqMWNoemRyNDAwMWUycW1odXJkZndjNGkifQ',
  'tfPnZpI90DtlwLpRck3mpA',
].join('.');

const flameIcon = L.icon({
  iconUrl: '/flame.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20]
});

function StatusSkeleton() {
  return (
    <div className="rounded-lg p-6 bg-gray-100 animate-pulse">
      <div className="mb-2 h-10 w-32 bg-gray-200 rounded mx-auto"></div>
      <div className="h-6 w-64 bg-gray-200 rounded mx-auto"></div>
    </div>
  );
}

function Navbar() {
  return (
    <nav className="px-4 md:px-12 lg:px-28 py-4 w-full bg-orange-900">
      <span className="text-3xl font-semibold text-white">
        Is Texas On Fire?
      </span>
    </nav>
  );
}

interface StatusCardProps {
  numFireIncidents: number;
  formattedFireArea: string;
  fetchDate: string;
  error: boolean;
}

function StatusCard({ numFireIncidents, formattedFireArea, fetchDate, error }: StatusCardProps) {
  if (error) {
    return (
      <div className="rounded-lg p-6 text-center bg-gray-700">
        <div className="text-2xl md:text-3xl font-bold text-white mb-2">
          Status Unavailable
        </div>
        <div className="text-lg text-white/90">
          Unable to load current Texas wildland fire data. Please try refreshing in a moment.
        </div>
      </div>
    );
  }

  const hasFires = numFireIncidents > 0;

  return (
    <div className={`rounded-lg p-6 text-center ${hasFires ? 'bg-orange-800' : 'bg-green-800'}`}>
      <div className="text-4xl md:text-5xl font-bold text-white mb-2">
        {hasFires ? 'YES' : 'NO'}
      </div>
      <div className="text-lg text-white/90">
        {numFireIncidents === 0 && (
          <>No large wildland fires in Texas as of {fetchDate}</>
        )}
        {numFireIncidents === 1 && (
          <>There is {numFireIncidents} large wildland fire in Texas</>
        )}
        {numFireIncidents > 1 && (
          <>There are {numFireIncidents} large wildland fires in Texas</>
        )}
      </div>
      {hasFires && (
        <div className="text-lg text-white/80 mt-1">
          {formattedFireArea} acres burning as of {fetchDate}
        </div>
      )}
    </div>
  );
}

interface FireTableProps {
  incidents: FireIncident[];
}

function FireTable({ incidents }: FireTableProps) {
  if (incidents.length === 0) {
    return null;
  }

  return (
    <div className="mt-6">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Active Fires</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-2 pr-4 font-semibold text-gray-700">Fire Name</th>
              <th className="py-2 pr-4 font-semibold text-gray-700 text-right">Acres</th>
              <th className="py-2 font-semibold text-gray-700">Date</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident, index) => (
              <tr
                key={incident.fire_number || `${incident.fire_name}-${index}`}
                className="border-b border-gray-100 hover:bg-gray-50"
              >
                <td className="py-2 pr-4 text-gray-900">{incident.fire_name}</td>
                <td className="py-2 pr-4 text-orange-600 font-medium text-right">
                  {(incident.area ?? 0).toLocaleString()}
                </td>
                <td className="py-2 text-gray-500 text-sm">{incident.report_date || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function App() {
  const [fireIncidents, setFireIncidents] = useState<FireIncident[]>([]);
  const [numFireIncidents, setNumFireIncidents] = useState<number>(0);
  const [formattedFireArea, setFormattedFireArea] = useState<string>('');
  const [fetchDate, setFetchDate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('https://texas-fire-map-453351226639.us-central1.run.app', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}`);
        }

        const res: ApiResponse = await response.json();
        const parsed: FireIncident[] = res.num_fire_incidents > 0
          ? JSON.parse(res.fire_incidents)
          : [];
        const incidents = parsed
          .filter((i) => Boolean(i.fire_name) && Number.isFinite(Number(i.latitude)) && Number.isFinite(Number(i.longitude)))
          .sort((a, b) => (b.area ?? 0) - (a.area ?? 0));

        setFireIncidents(incidents);
        setNumFireIncidents(res.num_fire_incidents);
        setFormattedFireArea(res.formatted_fire_area);
        setFetchDate(res.fetch_date);
        setError(false);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching fire data:', err);
        setError(true);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pb-8">
        {/* Status Section */}
        <div className="py-6 px-4 md:px-12 lg:px-28">
          {loading ? (
            <StatusSkeleton />
          ) : (
            <StatusCard
              numFireIncidents={numFireIncidents}
              formattedFireArea={formattedFireArea}
              fetchDate={fetchDate}
              error={error}
            />
          )}
        </div>

        {/* Map Section */}
        <div className="px-4 md:px-12 lg:px-28">
          <div id="mapid" className="rounded-lg overflow-hidden">
            <MapContainer
              center={[31.2813, -98.794]}
              zoom={5}
              style={{ height: '50vh', width: '100%' }}
              attributionControl={false}
            >
              <TileLayer
                url={`https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=${MAPBOX_PUBLIC_TOKEN}`}
                maxZoom={18}
                tileSize={512}
                zoomOffset={-1}
              />
              {fireIncidents.map((incident, index) => {
                const details = (
                  <>
                    <strong>{incident.fire_name}</strong><br />
                    {(incident.area ?? 0).toLocaleString()} acres burned<br />
                    {incident.report_date}
                  </>
                );
                return (
                  <Marker
                    key={incident.fire_number || `${incident.fire_name}-${index}`}
                    position={[Number(incident.latitude), Number(incident.longitude)]}
                    icon={flameIcon}
                  >
                    <Tooltip>{details}</Tooltip>
                    <Popup>{details}</Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        {/* Fire Table Section */}
        <div className="px-4 md:px-12 lg:px-28">
          {!loading && !error && <FireTable incidents={fireIncidents} />}
        </div>

        {/* Footer */}
        <footer className="py-6 px-4 md:px-12 lg:px-28 text-sm text-gray-500 mt-8">
          <p>
            Data from the{' '}
            <a href="https://www.nifc.gov/nicc/incident-information/national-incident-map" className="underline hover:text-gray-700">
              IMSR
            </a>{' '}
            via the{' '}
            <a href="https://www.nifc.gov/nicc" className="underline hover:text-gray-700">
              National Interagency Coordination Center
            </a>
          </p>
          <p className="mt-2">
            Built by{' '}
            <a href="https://koverholt.com/" className="underline hover:text-gray-700">
              Kristopher Overholt
            </a>
            {' · '}
            <a href="https://github.com/koverholt/texas-fire-map" className="underline hover:text-gray-700">
              GitHub
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;

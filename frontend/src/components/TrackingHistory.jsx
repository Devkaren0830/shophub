// Historial "dónde está mi pedido": el evento más reciente arriba
const fmt = (d) =>
  new Date(d).toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function TrackingHistory({ events = [], destination }) {
  if (!events.length && !destination) return null;
  return (
    <div className="tracking-history">
      {destination && (
        <p className="tracking-dest">
          <span>📍 Destino</span> {destination}
        </p>
      )}
      {events.length > 0 && (
        <ul>
          {events.map((e, i) => (
            <li key={e.id} className={i === 0 ? "latest" : ""}>
              <span className="tracking-dot" />
              <div>
                <strong>{e.location}</strong>
                {e.note && <em>{e.note}</em>}
                <small>{fmt(e.created_at)}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

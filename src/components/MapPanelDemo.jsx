export default function MapPanelDemo({ items = [] }) {
  return (
    <div className="relative h-[500px] rounded-xl border border-brand-fog shadow-card bg-[url('/demo/map-demo.webp')] bg-cover bg-center">
      <div className="absolute inset-0 bg-black/10" />
      {items.map((item) => (
        <div
          key={item.id}
          className="absolute bg-white text-[#003C56] text-xs font-semibold px-3 py-1 rounded-full shadow"
          style={{
            top: `${50 + Math.random() * 200}px`,
            left: `${100 + Math.random() * 400}px`,
          }}
        >
          {item.title}
        </div>
      ))}
    </div>
  );
}

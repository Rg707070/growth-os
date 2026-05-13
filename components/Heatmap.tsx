interface HeatmapProps {
  data: number[]; // 28 values, 0 = no activity, 1+ = activity
}

export function Heatmap({ data }: HeatmapProps) {
  return (
    <div className="grid grid-cols-7 gap-1.5 mt-2">
      {data.map((val, i) => (
        <div
          key={i}
          className="w-4 h-4 rounded"
          style={{
            background: val > 0
              ? `rgba(59,130,246,${Math.min(0.3 + val * 0.35, 1)})`
              : '#1e293b',
            boxShadow: val > 0 ? '0 0 6px rgba(59,130,246,0.3)' : 'none',
          }}
          title={val > 0 ? `${val} פעילויות` : 'אין פעילות'}
        />
      ))}
    </div>
  );
}
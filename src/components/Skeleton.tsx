export function SkeletonGrid() {
  const items = Array.from({ length: 6 });
  return (
    <div className="grid">
      {items.map((_, i) => (
        <div className="skelCard" key={i}>
          <div className="leagueBar">
            <div className="skelLine skelPulse" style={{ width: 140 }} />
            <div className="skelLine skelPulse" style={{ width: 86 }} />
          </div>
          <div className="cardBody">
            <div className="teams">
              <div style={{ flex: 1 }}>
                <div className="skelLine skelPulse" style={{ width: "70%" }} />
                <div style={{ height: 8 }} />
                <div className="skelLine skelPulse" style={{ width: "55%" }} />
              </div>
              <div className="skelLine skelPulse" style={{ width: 44, height: 18 }} />
            </div>
            <div style={{ height: 12 }} />
            <div className="skelLine skelPulse" style={{ width: "40%" }} />
            <div style={{ height: 12 }} />
            <div className="skelLine skelPulse" style={{ width: "52%" }} />
            <div style={{ height: 12 }} />
            <div className="skelBar skelPulse" />
            <div style={{ height: 12 }} />
            <div className="skelLine skelPulse" style={{ width: "88%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

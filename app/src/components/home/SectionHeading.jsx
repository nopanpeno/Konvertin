export default function SectionHeading({ number, kicker, title, intro, children }) {
  return (
    <div className="section-heading">
      <div>
        <p className="section-kicker"><span>{number}</span> {kicker}</p>
        <h2>{title}</h2>
        <p className="section-intro">{intro}</p>
      </div>
      {children}
    </div>
  );
}
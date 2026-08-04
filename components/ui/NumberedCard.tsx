type NumberedCardProps = {
  number: string;
  title: string;
  description: string;
};

export function NumberedCard({ number, title, description }: NumberedCardProps) {
  return (
    <div className="card-base flex flex-col gap-4 p-7">
      <span className="text-sm font-bold tracking-wide text-orange-dark">{number}</span>
      <h3 className="text-lg font-semibold text-navy-900">{title}</h3>
      <p className="text-sm leading-relaxed text-navy-500">{description}</p>
    </div>
  );
}

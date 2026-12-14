export function Icon({ name }: { name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG stroke is baked into the file
    <img className="icon" alt="" src={`/ui/icons/${name}.svg`} />
  );
}

import { PiggyBank, Plus, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
export function AnimalAvatar({
  name,
  size = 'normal',
}: {
  name: string;
  size?: 'normal' | 'large';
}) {
  return (
    <span className={`animal-avatar avatar-${size} tone-${name.charCodeAt(0) % 4}`}>
      <PiggyBank size={size === 'large' ? 52 : 25} strokeWidth={1.35} />
    </span>
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span className={`status status-${value}`}>
      <span />
      {value.replaceAll('_', ' ')}
    </span>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <PiggyBank className="mx-auto mb-3" size={35} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="text-link" href={href}>
      {children}
      <ArrowUpRight size={15} />
    </Link>
  );
}
export function AddLabel({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Plus size={16} />
      {children}
    </>
  );
}

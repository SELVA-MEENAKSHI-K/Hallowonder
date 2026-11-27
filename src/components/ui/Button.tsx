import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const cls = (variant: Variant, size: 'md' | 'sm', extra?: string) =>
  `btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${extra ?? ''}`.trim();

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'sm';
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'primary', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={cls(variant, size, className)} {...rest} />;
});

interface LinkBtnProps extends LinkProps {
  variant?: Variant;
  size?: 'md' | 'sm';
}
export function LinkButton({ variant = 'primary', size = 'md', className, ...rest }: LinkBtnProps) {
  return <Link className={cls(variant, size, className)} {...rest} />;
}

import { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

type ButtonVariant =
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'elevated'
  | 'text'
  | 'primary'
  | 'secondary'
  | 'danger';

type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

type ButtonRounded = 'sm' | 'md' | 'lg' | 'xl' | 'full';

type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  loading?: boolean;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

const variantStyles: Record<ButtonVariant, string> = {
  filled: [
    'bg-primary-800 text-white',
    'hover:bg-primary-900 hover:shadow-md hover:shadow-primary-900/20 hover:-translate-y-px',
    'active:bg-primary-900 active:translate-y-0 active:shadow-none active:scale-[0.97]',
    'focus-visible:bg-primary-900',
  ].join(' '),

  tonal: [
    'bg-dark-800 text-dark-200',
    'hover:bg-dark-700',
    'active:bg-dark-600 active:scale-[0.97]',
    'focus-visible:bg-dark-700',
  ].join(' '),

  outlined: [
    'bg-transparent text-primary-400 border border-border-main',
    'hover:bg-primary-600/8 hover:border-primary-500/30',
    'active:bg-primary-600/12 active:scale-[0.97]',
    'focus-visible:bg-primary-600/8 focus-visible:border-primary-400',
  ].join(' '),

  elevated: [
    'bg-dark-800 text-primary-400 shadow-sm shadow-dark-900/40',
    'hover:bg-dark-700 hover:shadow-md hover:shadow-dark-900/30 hover:-translate-y-px',
    'active:bg-dark-600 active:translate-y-0 active:shadow-sm active:scale-[0.97]',
    'focus-visible:bg-dark-700',
  ].join(' '),

  text: [
    'bg-transparent text-primary-400',
    'hover:bg-primary-600/8',
    'active:bg-primary-600/12 active:scale-[0.97]',
    'focus-visible:bg-primary-600/8',
  ].join(' '),

  primary: [
    'bg-primary-800 text-white',
    'hover:bg-primary-900 hover:shadow-md hover:shadow-primary-900/20 hover:-translate-y-px',
    'active:bg-primary-900 active:translate-y-0 active:shadow-none active:scale-[0.97]',
    'focus-visible:bg-primary-900',
  ].join(' '),

  secondary: [
    'bg-dark-800 text-dark-200',
    'hover:bg-dark-700',
    'active:bg-dark-600 active:scale-[0.97]',
    'focus-visible:bg-dark-700',
  ].join(' '),

  danger: [
    'bg-danger-600 text-white',
    'hover:bg-danger-700 hover:shadow-md hover:shadow-danger-900/20 hover:-translate-y-px',
    'active:bg-danger-800 active:translate-y-0 active:shadow-none active:scale-[0.97]',
    'focus-visible:bg-danger-700',
  ].join(' '),
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'h-8 px-3 text-xs gap-1.5',
  sm: 'h-9 px-4 text-sm gap-1.5',
  md: 'h-10 px-6 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  xl: 'h-14 px-8 text-base gap-2.5',
};

const iconSizeStyles: Record<ButtonSize, string> = {
  xs: '[&_svg]:size-4',
  sm: '[&_svg]:size-4',
  md: '[&_svg]:size-[18px]',
  lg: '[&_svg]:size-5',
  xl: '[&_svg]:size-5',
};

const roundedStyles: Record<ButtonRounded, string> = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
};

export default function Button({
  variant = 'filled',
  size = 'md',
  rounded = 'sm',
  icon,
  trailingIcon,
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const isIconOnly = (icon || trailingIcon) && !children;

  return (
    <button
      type={type}
      className={twMerge(
        clsx(
          'inline-flex items-center justify-center cursor-pointer',
          roundedStyles[rounded], 'font-medium select-none',
          'transition-[background-color,box-shadow,opacity,transform,border-color] duration-150',
          '[transition-timing-function:cubic-bezier(0.2,0,0,1)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400',
          'disabled:opacity-38 disabled:pointer-events-none disabled:shadow-none',
          'aria-disabled:opacity-38 aria-disabled:pointer-events-none aria-disabled:shadow-none',
          loading && 'relative !text-transparent pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          iconSizeStyles[size],
          isIconOnly && 'aspect-square !px-0',
          className,
        ),
      )}
      disabled={disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
      {trailingIcon && <span aria-hidden="true">{trailingIcon}</span>}
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="size-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        </span>
      )}
    </button>
  );
}

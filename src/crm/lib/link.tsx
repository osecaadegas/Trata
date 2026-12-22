import type { AnchorHTMLAttributes } from "react";
export default function Link({
  href = "",
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }) {
  const { prefetch, ...rest } = props;
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

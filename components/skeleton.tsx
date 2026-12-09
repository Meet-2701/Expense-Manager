"use client";

import { forwardRef, type HTMLAttributes } from "react";

export function Skeleton({
  className = "",
  style,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-pulse rounded bg-rule/50 ${className}`}
      style={style}
      {...props}
    />
  );
}

export function SkeletonText({
  className = "",
  lines = 1,
  ...props
}: HTMLAttributes<HTMLDivElement> & { lines?: number }) {
  return (
    <div className={`space-y-2 ${className}`} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-3/4 rounded" />
      ))}
    </div>
  );
}

export function SkeletonCard({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`glass-card rounded-2xl p-4 ${className}`} {...props}>
      {children}
    </div>
  );
}

interface SkeletonRowProps extends HTMLAttributes<HTMLDivElement> {
  leftWidth?: string;
  rightWidth?: string;
}

export function SkeletonRow({
  className = "",
  leftWidth = "w-32",
  rightWidth = "w-20",
  ...props
}: SkeletonRowProps) {
  return (
    <div className={`flex items-center justify-between gap-4 py-3.5 ${className}`} {...props}>
      <div className="space-y-2 min-w-0">
        <Skeleton className={`h-4 ${leftWidth} rounded`} />
        <Skeleton className="h-3 w-40 rounded" />
      </div>
      <Skeleton className={`h-5 ${rightWidth} rounded`} />
    </div>
  );
}
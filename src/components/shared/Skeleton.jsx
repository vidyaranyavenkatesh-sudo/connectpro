import React from 'react';

const SkeletonBox = ({ width = '100%', height = 16, borderRadius = 8, style = {} }) => (
  <div style={{
    width, height, borderRadius,
    background: 'linear-gradient(90deg, var(--border) 25%, var(--bg) 50%, var(--border) 75%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s infinite',
    ...style
  }}>
    <style>{`@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}`}</style>
  </div>
);

export function PostSkeleton() {
  return (
    <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <SkeletonBox width={44} height={44} borderRadius={99} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <SkeletonBox width="60%" height={12} />
          <SkeletonBox width="40%" height={10} />
        </div>
      </div>
      <SkeletonBox height={12} />
      <SkeletonBox height={12} width="90%" />
      <SkeletonBox height={12} width="70%" />
      <SkeletonBox height={160} borderRadius={12} />
    </div>
  );
}

export function MessageSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
      {[false, true, false, true, false].map((me, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start' }}>
          <SkeletonBox width="45%" height={36} borderRadius={me ? '12px 12px 2px 12px' : '12px 12px 12px 2px'} />
        </div>
      ))}
    </div>
  );
}

export function NotifSkeleton() {
  return (
    <div style={{ padding: '14px 16px', display: 'flex', gap: 12, borderBottom: '1px solid var(--border-light)' }}>
      <SkeletonBox width={44} height={44} borderRadius={99} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <SkeletonBox width="80%" height={12} />
        <SkeletonBox width="50%" height={10} />
      </div>
    </div>
  );
}

export function UserCardSkeleton() {
  return (
    <div className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
      <SkeletonBox width={48} height={48} borderRadius={99} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <SkeletonBox width="60%" height={12} />
        <SkeletonBox width="80%" height={10} />
      </div>
      <SkeletonBox width={80} height={32} borderRadius={99} />
    </div>
  );
}

export default SkeletonBox;
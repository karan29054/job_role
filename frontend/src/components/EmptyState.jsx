export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-5 px-3">
      {Icon && (
        <div
          className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
          style={{ width: 56, height: 56, background: '#f1f5f9', color: '#64748b' }}
        >
          <Icon size={26} />
        </div>
      )}
      <h5 className="fw-bold mb-1">{title}</h5>
      {description && (
        <p className="text-muted-jc small mx-auto mb-3" style={{ maxWidth: 420 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

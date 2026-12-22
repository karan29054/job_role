export default function LoadingSpinner({ text = 'Loading...', fullPage = false }) {
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center gap-3 ${
        fullPage ? 'py-5 my-5' : 'py-5'
      }`}
    >
      <div className="spinner-border text-primary" role="status" style={{ width: 32, height: 32 }}>
        <span className="visually-hidden">{text}</span>
      </div>
      <span className="small text-muted-jc fw-medium">{text}</span>
    </div>
  );
}

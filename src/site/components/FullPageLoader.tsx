/** Shown while the auth backend works out who is signed in. */
export default function FullPageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading">
      <span className="brand-mark loader-mark" aria-hidden="true">
        <i />
        <i />
      </span>
    </div>
  )
}

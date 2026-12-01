function Toast({ toast }) {
  const cls = toast.visible ? `show${toast.err ? ' err' : ''}` : '';
  return (
    <div id="toast" role="status" aria-live="polite" className={cls}>
      {toast.msg}
    </div>
  );
}

export default Toast;
(() => {
  const toast = document.createElement('div');
  const canPopover = typeof toast.showPopover === 'function';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dismiss;
  let finish;
  toast.className = 'bourbon-toast';
  toast.setAttribute('role','status');
  toast.setAttribute('aria-live','polite');
  toast.setAttribute('aria-atomic','true');
  toast.hidden = true;
  if (canPopover) toast.setAttribute('popover','manual');

  function hide() {
    if (toast.hasAttribute('popover') && toast.matches(':popover-open')) toast.hidePopover();
    toast.hidden = true;
    toast.classList.remove('is-visible','is-leaving');
  }

  function show(message) {
    if (!message) return;
    clearTimeout(dismiss);
    clearTimeout(finish);
    const host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
    if (toast.parentNode !== host) {
      hide();
      host.append(toast);
    }
    toast.hidden = false;
    if (toast.hasAttribute('popover') && !toast.matches(':popover-open')) {
      try { toast.showPopover(); }
      catch (_) { toast.removeAttribute('popover'); }
    }
    toast.classList.remove('is-leaving');
    toast.classList.add('is-visible');
    toast.textContent = message;
    dismiss = setTimeout(() => {
      if (reduceMotion.matches) {
        hide();
        return;
      }
      toast.classList.remove('is-visible');
      toast.classList.add('is-leaving');
      finish = setTimeout(hide,165);
    }, 2550);
  }

  window.BourbonToast = {show};
})();

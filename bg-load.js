/* The background remover library is the biggest download on the site (76 KB)
   and only the remove-background button needs it, so it is fetched on the
   first press instead of on every page load. */
let loading = null;

window.loadBgLib = function () {
  if (window.imglyRemoveBackground) return Promise.resolve(window.imglyRemoveBackground);
  if (!loading) {
    loading = import('./vendor/imgly/index.mjs')
      .then((m) => {
        window.imglyRemoveBackground = m.removeBackground || m.default;
        return window.imglyRemoveBackground;
      })
      .catch((e) => {
        loading = null;
        throw e;
      });
  }
  return loading;
};

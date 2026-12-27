function detect() {
  if (typeof document === 'undefined') return false;
  if (new URLSearchParams(location.search).has('software')) return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !gl;
}
export const softwareOnly = detect();

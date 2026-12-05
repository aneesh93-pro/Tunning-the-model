export interface WebGLSupportInfo {
  webgl2: boolean;
  webgl1: boolean;
  supported: boolean;
  rendererName: string | null;
  isSoftwareRenderer: boolean;
}

let cachedSupport: WebGLSupportInfo | null = null;

export function detectWebGLSupport(forceRefresh = false): WebGLSupportInfo {
  if (cachedSupport && !forceRefresh) {
    return cachedSupport;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    cachedSupport = {
      webgl2: false,
      webgl1: false,
      supported: false,
      rendererName: null,
      isSoftwareRenderer: false,
    };
    return cachedSupport;
  }

  let webgl2 = false;
  let webgl1 = false;
  let rendererName: string | null = null;

  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
      powerPreference: 'default',
    }) as WebGL2RenderingContext | null;

    if (gl2) {
      webgl2 = true;
      webgl1 = true;
      try {
        const dbg = gl2.getExtension('WEBGL_debug_renderer_info');
        rendererName = dbg
          ? String(gl2.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
          : String(gl2.getParameter(gl2.RENDERER) ?? '');
      } catch {
        rendererName = null;
      }
      gl2.getExtension('WEBGL_lose_context')?.loseContext();
    } else {
      const gl1 = (canvas.getContext('webgl', {
        failIfMajorPerformanceCaveat: false,
      }) ||
        canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (gl1) {
        webgl1 = true;
        try {
          const dbg = gl1.getExtension('WEBGL_debug_renderer_info');
          rendererName = dbg
            ? String(gl1.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
            : String(gl1.getParameter(gl1.RENDERER) ?? '');
        } catch {
          rendererName = null;
        }
        gl1.getExtension('WEBGL_lose_context')?.loseContext();
      }
    }
  } catch {
    webgl2 = false;
    webgl1 = false;
    rendererName = null;
  }

  const lowerName = (rendererName ?? '').toLowerCase();
  const isSoftwareRenderer =
    lowerName.includes('swiftshader') ||
    lowerName.includes('llvmpipe') ||
    lowerName.includes('software');

  cachedSupport = {
    webgl2,
    webgl1,
    supported: webgl2 || webgl1,
    rendererName: rendererName && rendererName.trim() ? rendererName.trim() : null,
    isSoftwareRenderer,
  };
  return cachedSupport;
}

export function clearWebGLSupportCache(): void {
  cachedSupport = null;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

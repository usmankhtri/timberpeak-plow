import { useLayoutEffect, useRef } from 'react';
import { platform } from '../platform';
import { standaloneBanner } from '../platform/standaloneBanner';

let nextRequest = 0;
const slotId='timberpeak-menu-banner';

export function MenuBanner() {
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const slot=ref.current;
    const panel=slot?.closest('main')?.querySelector<HTMLElement>('[role=dialog] > div');
    if (!slot || !panel) return;
    let clear: (()=>void) | undefined;
    let timer: number | undefined;
    let visibleSince = performance.now();
    function stop() {
      clearTimeout(timer);
      timer=undefined;
      const release=clear;
      clear=undefined;
      try { release?.(); } catch { /* optional SDK */ }
    }
    function place() {
      if (!slot || !panel || platform.blocked || document.hidden ||
          (__PLATFORM__==='standalone' && !window.timberpeakAdsAllowed)) {
        stop();
        return;
      }
      const rect=panel.getBoundingClientRect();
      const edge=slot.getBoundingClientRect();
      const fits = edge.width===300 && edge.height===250 && edge.right<=window.innerWidth &&
        edge.top>=0 && edge.bottom<=window.innerHeight && edge.left-rect.right>=
        (__PLATFORM__==='standalone'?150:24);
      if (!fits) { stop(); return; }
      if (clear || timer!==undefined || performance.now()<nextRequest) return;
      timer=window.setTimeout(()=>{
        timer=undefined;
        if (document.hidden || platform.blocked || !slot.isConnected) return;
        try {
          if (__PLATFORM__==='crazygames-full' && platform.banner) {
            const sdk=platform.banner;
            clear=()=>sdk.clearBanner(slotId);
            void sdk.requestBanner({id:slotId,width:300,height:250}).catch(()=>{});
          } else if (__PLATFORM__==='standalone') {
            clear=standaloneBanner(slotId,import.meta.env.VITE_GAM_UNIT ?? '');
          }
          if (clear) nextRequest=performance.now()+30000;
        } catch { stop(); }
      },Math.max(0,5000-(performance.now()-visibleSince)));
    }
    const visibility=()=>{visibleSince=performance.now();place()};
    const off=platform.onSuspend(stop);
    const observer=new ResizeObserver(place);
    observer.observe(panel);
    window.addEventListener('resize',place);
    window.addEventListener('timberpeak:ads',place);
    document.addEventListener('visibilitychange',visibility);
    place();
    return ()=>{
      stop();
      off();
      observer.disconnect();
      window.removeEventListener('resize',place);
      window.removeEventListener('timberpeak:ads',place);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[]);
  return <div aria-label="Advertisement" id={slotId} ref={ref}
    style={{position:'absolute',right:'max(12px, var(--right))',top:'50%',transform:'translateY(-50%)',
      width:300,height:250,zIndex:45,pointerEvents:'none'}}/>;
}

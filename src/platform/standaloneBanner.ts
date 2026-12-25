// Optional Google Ad Manager integration for the standalone site only.
// The publisher's consent manager must explicitly allow requests.
type Slot = {addService(service:unknown):Slot};
type Tag = {
  cmd:{push(callback:()=>void):unknown};
  defineSlot(path:string,size:[number,number],id:string):Slot|null;
  pubads():unknown;
  display(id:string):void;
  enableServices():void;
  destroySlots(slots:Slot[]):boolean;
};

declare global {
  interface Window {
    googletag?:Tag;
    timberpeakAdsAllowed?:boolean;
  }
}

export function standaloneBanner(id:string, path:string) {
  if (window.timberpeakAdsAllowed !== true || !/^\/\d+\/[\w./-]+$/.test(path)) return;
  const tag = window.googletag ??= {cmd:[]} as unknown as Tag;
  let active = true;
  let slot:Slot|null = null;
  if (!document.querySelector('script[src*="securepubads.g.doubleclick.net/tag/js/gpt.js"]')) {
    const script = document.createElement('script');
    script.async=true;
    script.crossOrigin='anonymous';
    script.src='https://securepubads.g.doubleclick.net/tag/js/gpt.js';
    document.head.appendChild(script);
  }
  tag.cmd.push(()=>{
    if (!active || !document.getElementById(id) || window.timberpeakAdsAllowed !== true) return;
    try {
      slot=tag.defineSlot(path,[300,250],id);
      if (!slot) return;
      slot.addService(tag.pubads());
      tag.enableServices();
      tag.display(id);
    } catch { /* A blocked tag never prevents play. */ }
  });
  return () => {
    active=false;
    if (slot) tag.destroySlots([slot]);
  };
}

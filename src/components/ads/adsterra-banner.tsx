'use client'

interface AdConfig {
  key: string
  src: string
  width: number
  height: number
}

// 728x90 — desktop leaderboard
const DESKTOP: AdConfig = {
  key: '9d27e516e4f4c8c1c0d7195cb493742f',
  src: 'https://dcengg.org/22/9d27e516e4f4c8c1c0d7195cb493742f',
  width: 728,
  height: 90,
}
 
// 300x250 — mobile banner (Adsterra dashboard new unit)
const MOBILE: AdConfig = {
  key: 'dd16ae98183edd52b350ebf0c35a86d8',
  src: 'https://dcengg.org/22/dd16ae98183edd52b350ebf0c35a86d8',
  width: 300,
  height: 250,
}

/**
 * Loads one Adsterra iframe ad into `ref`. `config` decides which
 * banner (desktop/mobile) renders; each placement gets its own
 * atOptions + script tag.
 */
function AdUnit({ config }: { config: AdConfig }) {
  const srcDoc = `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>html,body{margin:0;padding:0;overflow:hidden;}</style>
  </head>
  <body>
    <script type="text/javascript">
      atOptions = {
        'key': '${config.key}',
        'format': 'iframe',
        'height': ${config.height},
        'width': ${config.width},
        'params': {}
      };
    </script>
    <script data-cfasync="false" src="${config.src}"></script>
  </body>
</html>`


  return (
    <iframe
      title={`Advertisement ${config.width}x${config.height}`}
      srcDoc={srcDoc}
      width={config.width}
      height={config.height}
      scrolling="no"
      style={{ border: 0, display: 'block', maxWidth: '100%' }}
    />
  )
}

export default function AdsterraBanner() {
  return (
    <div className="w-full px-3 py-5">
      <p className="mb-1 text-center text-[10px] text-gray-400">
        Advertisement
      </p>

      {/* 300x250 — mobile */}
      <div className="mx-auto block w-full md:hidden" style={{ maxWidth: 300 }}>
        <AdUnit config={MOBILE} />
      </div>

      {/* 728x90 — desktop */}
      <div className="mx-auto hidden md:block" style={{ maxWidth: 728 }}>
        <AdUnit config={DESKTOP} />
      </div>
    </div>
  )
}

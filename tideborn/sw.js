(function worker(revision, hashes) {
  const scope = self.registration.scope
  const prefix = 'tideborn-' + scope + '-'
  const version = prefix + revision
  const files = Object.keys(hashes)
  async function valid(response, path) {
    if (!response || response.status !== 200) return false
    const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
    return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('') === hashes[path]
  }
  async function download(path) {
    // Standard cache reuse avoids fetching the initial game twice. Retry a
    // stale CDN response once at a URL specific to the expected release.
    let response = await fetch(scope + path)
    if (!(await valid(response, path))) {
      response = await fetch(scope + path + '?tideborn=' + revision, { cache: 'no-store' })
      if (!(await valid(response, path))) throw Error('Incomplete release at ' + path)
    }
    return response
  }
  const oldKeys = async () => (await caches.keys()).filter((k) => k.startsWith(prefix) && k !== version)
  async function install() {
    const old = (await oldKeys()).at(-1)
    const previous = old && (await caches.open(old))
    const cache = await caches.open(version)
    // A separate candidate cache is never exposed until the entire build
    // verifies. Bound memory use on phones and stop work after a failed file.
    const pending = [...files]
    async function copy() {
      while (pending.length) {
        const path = pending.pop()
        const hit = previous && (await previous.match(scope + path))
        const response = (await valid(hit, path)) ? hit : await download(path)
        await cache.put(scope + path, response)
      }
    }
    const tasks = Array.from({ length: 6 }, copy)
    try {
      await Promise.all(tasks)
    } catch (error) {
      pending.length = 0
      await Promise.allSettled(tasks)
      await caches.delete(version)
      throw error
    }
    await self.skipWaiting()
  }
  self.addEventListener('install', (e) => e.waitUntil(install()))
  self.addEventListener('activate', (e) =>
    e.waitUntil(
      (async () => {
        await self.clients.claim()
        await Promise.all((await oldKeys()).map((k) => caches.delete(k)))
      })()
    )
  )
  self.addEventListener('message', (e) => {
    if (e.data !== 'tideborn:status') return
    e.waitUntil(
      (async () => {
        const cache = await caches.open(version)
        const present = new Set((await cache.keys()).map((req) => req.url))
        e.source?.postMessage({
          type: 'tideborn:status',
          revision,
          ready: files.every((f) => present.has(scope + f)),
        })
      })()
    )
  })
  self.addEventListener('fetch', (e) => {
    const request = e.request
    if (request.method !== 'GET' || !request.url.startsWith(scope)) return
    const path = request.url.slice(scope.length).split('?')[0] || 'index.html'
    if (!Object.hasOwn(hashes, path)) return
    e.respondWith(
      (async () => {
        const cache = await caches.open(version)
        const cached = await cache.match(scope + path)
        if (cached) return cached
        // Storage eviction should never introduce a different build's files.
        const response = await download(path)
        await cache.put(scope + path, response.clone()).catch(() => {})
        return response
      })()
    )
  })
})("ca1ca32937959341-display1-input2",{"art/aquarium.webp":"5df33116eaae845e8c9d691b173152c46dd11e9ccc0fec1d9c31c411d704907b","art/boat.webp":"15282cb1aa554ab9bd7eefc1d25dc940df073f370262419860663b9cf01062fa","art/boat1.webp":"0ac89cbe453cb77f741e966be36751d3f71eaf24bacba5ad59006b2ec02ff868","art/boat2.webp":"a41b9a5762c374f21c52c5c5bdb043a385a7d4fa863c5f5669d14d3ca4373a5b","art/boat3.webp":"8234b4ca365db455355a04e0b43d89a2291b05f8081340595d9c6d104e874bcd","art/chart.webp":"3d78eac4964b05b9976ec4eaee4d34f54dfb2f5176e221855b82b1bb3cfb6a2e","art/coral0.webp":"ddb66cd96814926907ccaaf7b504723399a3ff33dca6bcc2fee331a25d4aa0d0","art/coral1.webp":"47fb78d7de499a611057c16121dd49373d6b9587a040fb4a8881dda989545e85","art/cove.webp":"e175bafca8f91ad0bc7b2f64740b0e6f92049b4aee0f5c1a4ccdd21ddf848cb2","art/f0.webp":"f04814215c1b35294b5b5c0a3206cf8f9ab60c4deb2b62853f15456d035f6dba","art/f1.webp":"4b304cc17c8d088b93bb741109b1dcea64378a1a0c438bfe3771778a73946f21","art/f10.webp":"21fd52b78873e346e43b75e0b62447c5e310c409274d31188637ce8e31c23a3f","art/f11.webp":"7d422fba746f464d2fc79f9e2e5725d8b7aaadf80c3cfa295ff44badaaf29552","art/f12.webp":"6254d1dfb7f67173863691112aec175caf31d868c64ee314dee734db35eb3ad3","art/f13.webp":"68d3036fa6766866ad385ccd31a85a8a17018385501a5197468f89d7d01f3ffc","art/f14.webp":"3ef4b751485ba74d36b0312d720358a4a32d46653d8f3849bb8a2003d0179ba7","art/f15.webp":"e3ac1d5d5b9f3bad8dd584355aebe74d4ad497369e81034b9edf3cc4aff02955","art/f16.webp":"546174a7d175c559996816b1316a2c712299a4174e6124f77e18029ea42dd4b4","art/f17.webp":"d02820581a4476c658f1b66964fd668111db2ed1a9b952021a17706b54957624","art/f18.webp":"5fd528330e6135c03f997408edb1a0c62a0cf08a2916b121bc4c9c6cfd479145","art/f19.webp":"45e114626cb35d47380f17ea7dfe42a54b634bcbdfaf6b7e2e3bb0fed70c192f","art/f2.webp":"6be3b5b63d74013c11c3b2274cf4eb896c4ec44a45369aa63e107da19bd88b05","art/f20.webp":"60858840a5f9f9b80a1918fd4b09e5f4eba5da137e076fed2f3807717eb0b7c8","art/f21.webp":"b1ef9e2be32fd33757541911b8667081096a7acf586c461c31cce60a7d7e2fab","art/f22.webp":"dbde044e548d480d3f6a34d4367c1106411caca12d6d4bb3ef297c81d76667d7","art/f23.webp":"e2b1453656622dc2c6c216589a4f4e6be0a61350ed707874b0e9e14f32113414","art/f24.webp":"aaa0180a44e0d1818863aca416b3c5f7a6818de3f3d508ee94e8ec56b64c9015","art/f25.webp":"4d958ceb9d9feaf1c74c620941dbf0b1a41a93f77a121caf3166ccb46297b324","art/f26.webp":"4a9e8d3bab7209a8bcb0ea3def7a334bfee381b39fc63ce7af5e915c145ebc94","art/f27.webp":"cbcceda04f81d911985150ee02ecfa14d47a4e39ae5087dc71d8a0839a2fae03","art/f28.webp":"27c8e343bd1ff2ad6d15d0b02579beeac0f579504c01185fc8a1fa0bc41bde98","art/f29.webp":"73f733774e509db24232ee406611646364ec0767f457d44b0339a4f3f9760f34","art/f3.webp":"cfcdddc4af90528d640294b9119ce71e3fde2a76ef9de24ceef359bbcf8f02cd","art/f30.webp":"6d3c3d6e7991795a6a922b9c43d8d328bbebc56337c291c803c75bbddd2af843","art/f31.webp":"5e34db099aee8f7a9dd93831420cefe7c71e7e870a6d20f268d0edcae61658c6","art/f32.webp":"3aac413593289178e52ae54eb79c5664e400e1beac8a4a376b67f5f8272a74cf","art/f33.webp":"ba69dd3d1bf6fd934fa34fbbd75117b4ddcc0fe6009bb64425879cc9d4fab6df","art/f34.webp":"dd1081b8efd3ca359f759962ed552610d97be14ff9406c320292c13ea134e1af","art/f35.webp":"2ccac2b08caed75d6b3a169ad12feb7dcfb629ef9666772ae3cbee26b7febcb8","art/f36.webp":"0fb8d6b38b08aec66e7b6d61af6100d5091348a7387b332f139be471960b4638","art/f4.webp":"d5101e83c5bb08e29f54e195285ca6ce73229e8ce78cb7d3e5e78b6c54b459fd","art/f5.webp":"ceb513a1e207c11995535fbc52b7bbe06a837a65690a3737a6d01bb864f00759","art/f6.webp":"bb51db196b9604d279391a832a5837ba33caaf08e30f2024a4f0f6838d9fa30d","art/f7.webp":"155af6fe8ea80ce59c16c46e93075f12af57ff10b04aa02e2f7aaa66d23e2843","art/f8.webp":"e00ab505f396536e10fa5d6dc3fbeca8b12ed0d2cea2fbcb9789095e73cacd75","art/f9.webp":"a503f6fdc42b28ea03e237cf5102e39f6b5c9777a7f20eb57bce30c3cac19932","art/i0.webp":"01ab9ef5bc5192a92e047d7ad742525df9310a8452a9f1ebde3c00e1d2245cbe","art/i1.webp":"9c5f4a8005cf976a2adfd5e1ca073860ce6d7754e420dbbd2a168587ddff1968","art/i10.webp":"99632289dd5d371acd4b87ec08770c07d0613a2c115c948ffdba57e960322f18","art/i11.webp":"bd9d905c4753587d1e7c51d42c0595be1f37f0abc3bf9c572c4442a8173a3291","art/i12.webp":"68038940b4b3f3d0ba6c496af1670e60ab4c8b9f05afd7d760a60dd7343a5010","art/i13.webp":"21d57e70cbbb5b3c313877db67d1f73be0eea9748a6be187d53cfb54738532bf","art/i14.webp":"ecd550e4a15639a85fb7446b9c77629b64264469ac3f6c4f1546f681a5a9952c","art/i15.webp":"4eb88b51327b7e1a7b79c934050a2127d89645b213a25aa7201d9d1f24003a22","art/i16.webp":"f657431b127f870b50717f8ab7dcacf64007fbc68930b9d7db919ccef2a86677","art/i17.webp":"e6681d3e6b63504639aa156fc6bd767798435a68794001c3c11f228c093dfbc3","art/i18.webp":"317b647002cb4c102d66f3887c5d5a8d87f2e26f1bc9d71817b79d6e0536b84b","art/i19.webp":"8a7d58d6933b385dacddc844b6c1f5aeb324b128f424507f44e5ac4ec42ec8a5","art/i2.webp":"dcfd6915833aaa44afa45cb7c197070ddd4e821adb6060b5624f070f0c8acb68","art/i20.webp":"fb5ef4f475b69c8035c3c5587e3fbfa473f5635d3ceed9ee4726fa93c5a2d43e","art/i21.webp":"4b7d34f798925f5f9d65c910f48cb9d991c55d61831fe851de3b927f13dd5f27","art/i22.webp":"389019617a119bf54d756bb65996b049f22fd8c5486f8a1d0660c7f8aa157b2d","art/i23.webp":"034aad40e8357663137acd76a5008f43931085157a73c25ba69e2f196874f1ad","art/i24.webp":"a3b21d13ee09bf6d895df04761971dc9e03a3f1f55b5727ab2bb6a00acc0e8e2","art/i25.webp":"347be70ce1c38504c60b59097b497b94e360917fa2877590e4e1f19bd68c3b23","art/i26.webp":"f586baecd30a89f074d543d39de7c937b7288611b4ec866d1d52ea3b09e90f9b","art/i27.webp":"7a0f59117772ac40f1fa5677bda4bfc039e60982721021bd47a455d252843d64","art/i28.webp":"949ac2a8e47bba8d54fbf570cadc9f07dfcc42604716bc9bedec2859ded14016","art/i29.webp":"41ca53e51fbd462d72ce64829ffa67c1e11d0427976508e31688300970a76c0b","art/i3.webp":"2852e71d9a6e4b8b9631969f2ab434af1db04d42a4deaa89ee36587d0a787fbf","art/i30.webp":"f84250d0026003b3455e414f0cd9545234ca41a91d55a67772dc6e9224f8b0c4","art/i31.webp":"8f430d8d482a8f1cea6220cb6331a20de2b59c5147c85835c4ddfb3fadd04e94","art/i32.webp":"adce7536b72d031f21000e4e4bf5521cac2919f57d6d9f4123196ad92dcd5e38","art/i33.webp":"d2210a67a4735235710831f47442fb329b5242d7a2e1ee258a1c6dfa32f0c228","art/i34.webp":"8d11853f61c330003993e9eb04b8f45181dbeb58ed062e768e3a0e7fcd7bef55","art/i35.webp":"f9dfd3678422ab9619fe222b4828ae7e874aa9087b46f60bfb61c2bb4ad3ae55","art/i4.webp":"8659c24ec40eb6a4be4ce64c8a31f7637afcae850cc9eb5ce4eacd9298e3bc14","art/i5.webp":"027446dfec4837b6cf30402d136a1fd9ced05237e0003f8d5fe38ed667de48f4","art/i6.webp":"81e5db7b39ef896342dc4a3bf606b866772ab70702805a2631ee3571facf3f52","art/i7.webp":"4fbfb5ea18a7c3f659544c6be322ed7840939a2d2c7cc300f08bf0471254e441","art/i8.webp":"d98b0588368501b4c4576786a74bb89ae07da1a4f8f0f3c605d908e2749df712","art/i9.webp":"ff4ae65ab8410d9a07c25cf130e03e6937116be0e6f0e199497d5f0aa24e30a3","art/ice.webp":"528c41083c29316a4fdfb781703f0bf9ea1f9181d3bfb7a8c58ab59944fed1a7","art/kelp.webp":"bab7d886fa8d226439659fe8f4af0aac22dceae3c0b8cf310e331aef5d62091e","art/logo.webp":"f39acbbfca2b3ce987278d387d3b87d2a5710d7d68b76575641fd418c0a3f641","art/map.webp":"c5da9c6efdf14f11c061f277beef5f6f56c0698a3923c196c079f5a8eec72c72","art/port.webp":"ffd1b51c07d8716aee374885becce13a1ece5874aefa3744912c4bf213c9af6d","art/ruins.webp":"9911cc8bbd3c212d8ece4b276c7d1d96529c0639781846d58640475bd4b45750","art/sea10.webp":"418c1ac3acdbfde468386df59c1fd1e2b7c0c13b15e0520782751ff11eaffe23","art/sea3.webp":"7667908ef1a7df8877af40393be4ea1c1a1304d70a4cc68e824ceedd95614497","art/sea4.webp":"ae1329f822ea4e534f54a2d078d4e84d07d2077740add4229915ea69e9afa4ab","art/sea5.webp":"05d438ec717b3f99c7ec03392a5aaf885fd6ffaa5f7cd65937e45cba47d4ebe7","art/sea6.webp":"3979e58cdcff23505cf0493d835b42a4995d18d30bda7f98620cbea125938460","art/sea7.webp":"e087d37656a8711f5e3068942efe6459bdfa231f7e7523feb55000066d200772","art/sea8.webp":"6a0bd5460b648ff79e54379d6723af4db1c1c7071423868aa0bf84a36175bd48","art/sea9.webp":"43cdd22476e8cc1714fca7c7681d43debe5739ca80cb058920f1ae645c9eb689","assets/almendra-latin-700-normal-CcSzIg09.woff2":"2a7027702a8f6f31d61f3353f6e3aa3a4a3f7ce418e597cc4e6c3c0d6118dd23","assets/almendra-latin-700-normal-Kc8Sb4gi.woff":"9692545819e7078157df6fdb3c3d877ab940fa89be26f8648410dc79c204ef89","assets/cinzel-latin-800-normal-69OYDlL6.woff":"f4e0646d7daff85da7c61990ca928b80b857d110ca5495e274dccb2105de407c","assets/cinzel-latin-800-normal-CwkMVn6z.woff2":"47fd3e35a90ae2198df04cdc9f036011f1b58f6e97878de7aa9258c35f6ac665","assets/index-BMAqbJNq.js":"91676635cb481291e9be0678269a65cb2e37d676d493104fd6d5c605a953d0aa","assets/index-D8hNbrqO.css":"fce69a25bd62e47a8e66794e2e6121d9d44eeace8699fad1fdc0bdc1f5a9afc9","assets/nunito-sans-latin-700-normal-CICRJDmU.woff2":"cb84238e7b852f2d22b91a598289f13b31cbc7a2d618fd2c0628ecb69459fbeb","assets/nunito-sans-latin-700-normal-CLVG92B9.woff":"fe7ef3a1c3ca27c92cf6de0d060f4d42db3e56a2b48ac00cbb5b535909b0a276","assets/nunito-sans-latin-900-normal-BhewUpNa.woff2":"bb6637092363a0f9547b42617f66ef6b207922011684ecde9c853078611c3934","assets/nunito-sans-latin-900-normal-CVRJ8ULY.woff":"85465f059710d099822d03d71b301f07d3307a5f5804bda31fb05e4d22d875ee","assets/phaser-DFK5Ua9d.js":"f9025c1a29bc3ae097dd886ce07717b297466da1ce8f032c8294252ce6cf5cdb","icon-180.png":"bd82e4f065f6895c5ff9a79208ed56c6e0416a954c4f5b235185eb4d17609efd","icon-192.png":"d4f324ed95ef6aa34e98d2b35067b67da1f188f8f8d54497dece9d6b7993006e","icon-512.png":"a417b346119e2cd1180f4201a664fe36c7132a12672d3b29372e32de694dd471","index.html":"69e822601f9196528f5e36415f7433e568d7b3d24cb4c5b750e63660f2ae03c9","licenses/almendra.txt":"17adb114c5240fedf08312315c01c9ca7979a8df188ed5f284e5702bd6f6d276","licenses/cinzel.txt":"f5a242cf68ad6ebd0603b3359a74c593ca080318a681035be5296ba2c6b04ae6","licenses/lucide.txt":"668dcc52803480e0a026b31140a4cae668772663cd764e5991d252eef03f98db","licenses/nunito-sans.txt":"6632e6c45fcc18cc03909a0a53d84e9775185e06203ff80d6367cf93959b91a8","licenses/phaser.txt":"080f3d5539e766bb556df5b8e86c4f5d581ece35c692b80956ca352b84d29134","manifest.webmanifest":"7f61a2caecbe478abf4fa6729cc96814f11aae7a2d34150c4c3d501d211698b1"})

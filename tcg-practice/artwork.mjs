// Match the embedded JPEGs by content, independent of PDF page order, object
// numbers or repeated copies. These checksums are the entire public manifest.
const prints = {
  'EB05-047': '50ff058e29c1495b2d3accabc008def49866e66c8980d9a91948ba8cbfb74470',
  'OP14-096': 'd687fd92da99e0dfc467dcb1a61ac845fa6fb20cccaefdd0aec5307c5e379941',
  'OP14-120': '4970654fe67b8bb0380dc96b1abe5a8ee3019298fcbb3b107df0d5e268e6fe0d',
  'OP15-088': '65bef5a9d558f1f828a5f4e3849b5406e45f6bd55cb2c539238ce50dfe225c0b',
  'OP15-092': '9b2c6f82aeb627310201c299afb31a8281075622554d9c989dd3839f5e1f0f5d',
  'OP17-079': 'e1d671bfe3856f057f12d64183ccb0d12f5cf6a3059648f4e8be849f7dab1c7a',
  'OP17-080': '09cbb7e8e6d17bbf8e9410c69ca7415678e2efa2c71b62bdb2e5500647b74409',
  'OP17-081': '7eee89164744ffe5c83262f7ca5a2197ef4ed96bf7288e727d5df65857fc4afd',
  'OP17-082': 'd3b6eecd89dab7603ed8a61762fb82feffc74defca7d6fef8ba93a282a7527cd',
  'OP17-084': 'd3ef654127337e0c343a4110855f1fc2a0ceba1cfe74927e5b569a74a89e86b7',
  'OP17-086': '80057a2a09c7ab184147ac333acde29b8e79106931db2a67201874f1019ff1db',
  'OP17-087': '73787b23c49a3d978969f233f233af35d71619e76838583750c7ef40001dac98',
  'OP17-089': '493ed75602acd3261838e6880fabc13b2b38cae97dbead238ed51859969dcb5e',
  'OP17-090': '853f6e00e2448e3143545d9a0cd1afbb50d5a8ef5394b4614db5d097d24fabba',
  'OP17-093': '24105f68a6df215428b79f204276a599b4baa8f71221292036c4ae077cbe61b7',
  'OP17-094': '639df2cd5ed934ead9bf1a5ec13af0cc394ddf7fb85725ddfe9068640bb9bcf8',
  'OP17-095': '61abf06e4e05fb96ef0ba29f27f705af9971a871eae05a57e38bc97b679bea66',
  'OP17-096': '15627bbbee4b2cbb26c60b0a8d056d05074d49d09691fbafc9b86c8b5f88d73a',
  'OP17-098': '59a3931c56926150a6a2fa6d28c23825732ac2605bbd450ad35c06038117fa83',
  'OP17-119': '498659f4facf71b3648e8e22bd902c670dbe15dd52d8f156e3248b5b0ca38edf'
}
const ids = Object.keys(prints)
const known = new Map(ids.map((id) => [prints[id], id]))
export const printCount = ids.length

async function checksum(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

// The Elbaph sheet contains complete, unencrypted JPEG streams. Read only
// those bytes. Never render a selected PDF, parse its actions or follow links.
export async function readSheet(file) {
  if (file.size > 20 * 1024 * 1024) throw Error('Choose the Elbaph Luffy PDF, up to 20 MB.')
  if (!globalThis.crypto?.subtle) throw Error('Open the game over HTTPS to check the card images.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-')
    throw Error('Choose the Elbaph Luffy PDF from Files.')
  const images = {}
  let start = -1,
    candidates = 0
  for (let i = 0; i < bytes.length - 1; i++) {
    if (bytes[i] !== 255) continue
    if (bytes[i + 1] === 216 && bytes[i + 2] === 255) start = i
    if (start < 0 || bytes[i + 1] !== 217) continue
    const jpeg = bytes.subarray(start, i + 2)
    start = -1
    if (jpeg.length < 1024 || jpeg.length > 1024 * 1024 || ++candidates > 128) continue
    const id = known.get(await checksum(jpeg))
    // A subarray would retain the entire PDF in IndexedDB, including metadata.
    if (id) images[id] = jpeg.slice().buffer
  }
  const count = Object.keys(images).length
  if (count !== printCount)
    throw Error(
      'Matched ' +
        count +
        ' of ' +
        printCount +
        ' cards. Choose the original six-page Elbaph Luffy PDF. Your artwork is unchanged.'
    )
  return images
}

// One atomic record separate from the service worker, match and deck saves.
// Use ArrayBuffers instead of persisting temporary blob URLs or Safari File handles.
function storage(mode, images) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('ronin-tcg-local-artwork', 1)
    let expired = false
    const timeout = setTimeout(() => {
      expired = true
      reject(Error('Storage unavailable'))
    }, 2500)
    opening.onupgradeneeded = () => opening.result.createObjectStore('prints')
    opening.onerror = () => {
      clearTimeout(timeout)
      reject(opening.error)
    }
    opening.onsuccess = () => {
      clearTimeout(timeout)
      const db = opening.result
      if (expired) {
        db.close()
        return
      }
      try {
        const tx = db.transaction('prints', mode === 'get' ? 'readonly' : 'readwrite')
        const store = tx.objectStore('prints')
        const req = mode === 'put' ? store.put(images, 'elbaph') : store[mode]('elbaph')
        tx.oncomplete = () => resolve(req.result)
        tx.onabort = () => reject(tx.error)
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

const urls = new Map()
export function imageURL(id) {
  return urls.get(id)
}
export const artwork = { saved: false, error: '' }

function display(images, saved) {
  const next = new Map()
  try {
    if (images)
      for (const id of ids) {
        const blob = new Blob([images[id]], { type: 'image/jpeg' })
        next.set(id, URL.createObjectURL(blob))
      }
  } catch (error) {
    next.forEach((url) => URL.revokeObjectURL(url))
    throw error
  }
  urls.forEach((url) => URL.revokeObjectURL(url))
  urls.clear()
  next.forEach((url, id) => urls.set(id, url))
  artwork.saved = saved
  artwork.error = ''
}

export async function restoreArtwork() {
  try {
    const images = await storage('get')
    if (!images) return
    artwork.saved = true
    for (const id of ids) {
      const bytes = images[id]
      if (
        !(bytes instanceof ArrayBuffer) ||
        bytes.byteLength > 1024 * 1024 ||
        (await checksum(bytes)) !== prints[id]
      ) {
        artwork.error = 'Saved images are incomplete. Choose your PDF again or remove the saved artwork.'
        return
      }
    }
    display(images, true)
  } catch {
    artwork.error = 'Could not read artwork storage. You can still choose a PDF for this session.'
  }
}

export async function applyArtwork(file, remember) {
  const images = await readSheet(file)
  let saved = false
  if (remember) {
    try {
      await storage('put', images)
      saved = true
    } catch {
      /* A full or restricted browser can still display the local file. */
    }
  }
  display(images, saved)
  if (remember && !saved) artwork.error = 'Storage unavailable. Images will last until this tab reloads.'
}

export async function removeArtwork() {
  if (artwork.saved) await storage('delete')
  display(null, false)
}

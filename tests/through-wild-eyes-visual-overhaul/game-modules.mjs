// Load one instance of each game module in Node, as the browser does.
// The release imports carry ?v=... to rotate the offline cache. Test files
// use stable paths to the same files. With both URLs in Node, a family's
// WeakSet and its record can belong to different copies of the simulation.
import {registerHooks} from 'node:module';

const base = new URL('../../through-wild-eyes-visual-overhaul/js/', import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    const result = nextResolve(specifier, context);
    if (!result.url.startsWith(base)) return result;
    return {...result, url: result.url.replace(/(\.js)\?v=[\w-]+$/, '$1')};
  }
});

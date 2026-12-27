"""Register all full-size plates, slot sprites and dye stencils in the game manifests."""
import json, shutil, sys
from pathlib import Path

from check_stance import check_stance

root=Path(__file__).resolve().parents[2]/'docs/assets/studio-wardrobe'
short={'hair-'+s for s in 'peach cocoa lilac silver cafe coast forest starlit blossom'.split()}
def install(sources):
    files=['manifest.json','long-hair-v2.json','outfits-v1.json']
    books=[json.loads((root/f).read_text()) for f in files]
    plates={}
    for source in sources:
        records=json.loads((source/'cuts.json').read_text())
        # A new stencil cannot be worn over an older exposure. The full
        # length skirt comes from a second photo session with its own prints.
        if 'top-night-wool' in records:
            required = {key for key in books[2] if key.startswith('top-night_bottom-')}
            required.update(('top-night','top-night@2','top-night-wool@2'))
            missing = required - records.keys()
            if missing:
                raise ValueError('Missing night coat exposures: '+', '.join(sorted(missing)))
        for key,entry in records.items():
            if key.startswith('wear-') or (key.startswith('top-') and '_bottom-' in key):
                book=books[2]
            elif (key.startswith(('mens-','cape-','mantle-','look-')) or key.removesuffix('@2').endswith('-jewel')
                  or key.removesuffix('@2') in ('top-night','top-night-wool')
                  or '-face-' in key or key.split('_')[0].split('@')[0].removesuffix('-dye') in short):
                book=books[0]
            else:
                book=books[1]
            book[key]=entry
            plates[entry[0]]=source
    # Check the final layers, including overrides from older tailoring packs.
    # A failed check must leave both the installed assets and manifests untouched.
    check_stance(root, books[0], plates)
    for filename in {entry[0] for book in books for entry in book.values()} & plates.keys():
        if not (root/filename).exists():
            shutil.copyfile(plates[filename]/filename,root/filename)
    for name,book in zip(files,books):
        (root/name).write_text(json.dumps(book,sort_keys=True,separators=(',',':')).replace('],','],\n')+'\n')
if __name__=='__main__':
    install(list(map(Path,sys.argv[1:])))

"""Register all full-size plates, slot sprites and dye stencils in the game manifests."""
import json, shutil, sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'docs/assets/studio-wardrobe'
short={'hair-'+s for s in 'peach cocoa lilac silver cafe coast forest starlit blossom'.split()}
def install(sources):
    files=['manifest.json','long-hair-v2.json','outfits-v1.json']
    books=[json.loads((root/f).read_text()) for f in files]
    for source in sources:
        records=json.loads((source/'cuts.json').read_text())
        for key,entry in records.items():
            if key.startswith('top-') and '_bottom-' in key:
                book=books[2]
            elif (key.startswith(('mens-','cape-','mantle-')) or key.endswith('-jewel')
                  or '-face-' in key or key.split('_')[0].split('@')[0].removesuffix('-dye') in short):
                book=books[0]
            else:
                book=books[1]
            book[key]=entry
            if not (root/entry[0]).exists():
                shutil.copyfile(source/entry[0],root/entry[0])
    for name,book in zip(files,books):
        (root/name).write_text(json.dumps(book,sort_keys=True,separators=(',',':')).replace('],','],\n')+'\n')
if __name__=='__main__':
    install(list(map(Path,sys.argv[1:])))

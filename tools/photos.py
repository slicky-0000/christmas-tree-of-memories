"""Prepare the private input photos for a small, static public site.

Run with a Drive ZIP or a directory of pictures. Source names and metadata
are deliberately kept out of the output. The deploy folder only gets WebP.
"""
import argparse
import hashlib
import io
import re
import zipfile
import sys
from pathlib import Path
from collections import Counter
from PIL import Image, ImageOps, ImageCms, ImageDraw, ImageFont, ImageFile
import pillow_heif
pillow_heif.register_heif_opener()
Image.MAX_IMAGE_PIXELS = 100_000_000
ROOT = Path(__file__).resolve().parents[1]
PICS = ROOT / 'docs' / 'photos'
TILE = 256
SIZE = 2048
BORDER = 4
SUFFIX = {'.jpg', '.jpeg', '.heic', '.heif', '.png', '.webp', '.avif'}
# Only the tiny square print is cropped. Positions keep subjects in frame.
FOCUS = {
    1: (.08,.5), 2: (.88,.5), 3: (.5,.10), 4: (.5,.24), 5: (.5,.94),
    6: (.5,.57), 7: (.54,.5), 11: (.71,.5), 12: (1,.5), 13: (.87,.5),
    14: (.77,.5), 16: (.80,.5), 17: (.85,.5), 19: (.96,.5), 20: (.65,.5),
    22: (.73,.5), 23: (.76,.5), 24: (.06,.5), 25: (.12,.5), 26: (.67,.5),
    27: (.87,.5), 28: (.73,.5), 32: (.5,1), 33: (.5,.08), 34: (.5,.05),
    37: (.5,.04), 38: (.5,.21), 39: (.5,.20), 40: (.5,.8), 41: (.5,.08),
    43: (.5,.42), 45: (.5,.52), 46: (.5,.02), 47: (.63,.5), 48: (.35,.5)
}
SRGB = ImageCms.createProfile('sRGB')
def accepted(name):
    p = Path(name)
    return p.suffix.lower() in SUFFIX and not p.name.startswith('.') and '__MACOSX' not in p.parts
def files(source):
    if source.is_dir():
        for p in sorted((p for p in source.rglob('*') if p.is_file() and accepted(p.name)),key=lambda p:p.name.lower()):
            yield p.name,p.read_bytes()
    else:
        with zipfile.ZipFile(source) as z:
            for item in sorted((i for i in z.infolist() if accepted(i.filename)),key=lambda i:Path(i.filename).name.lower()):
                if item.file_size > 160*1024*1024:
                    raise ValueError('Oversize source image')
                # Use the entry itself, to preserve duplicate filenames in ZIPs.
                yield Path(item.filename).name,z.read(item)
def decode(data):
    with Image.open(io.BytesIO(data)) as image:
        image.load()
        icc = image.info.get('icc_profile')
        image = ImageOps.exif_transpose(image)
        if icc:
            try:
                profile = ImageCms.ImageCmsProfile(io.BytesIO(icc))
                image = ImageCms.profileToProfile(image, profile, SRGB, outputMode='RGB')
            except (ImageCms.PyCMSError, OSError, ValueError):
                image = image.convert('RGB')
        if image.mode != 'RGB':
            image = image.convert('RGB')
        image.info.clear()
        return image
def write_web(image,out,quality,method=4):
    # No Exif, geolocation, embedded thumbnails, XMP, source names or ICC profile.
    image.info.clear()
    image.save(out,format='WEBP',quality=quality,method=method,exif=b'',icc_profile=b'',xmp=b'')
def quick_sheet(images, target, square=False):
    w, h = (152,152) if square else (152,175)
    cols=8 if square else 10
    rows=(len(images)+cols-1)//cols
    sheet=Image.new('RGB',(cols*w,rows*h),'#111d22')
    d=ImageDraw.Draw(sheet)
    try: f=ImageFont.truetype('arial.ttf',14)
    except OSError:f=ImageFont.load_default()
    for i,im in enumerate(images):
        img=im.copy()
        img.thumbnail((w-6,h-22),Image.Resampling.LANCZOS)
        x,y=(i%cols)*w,(i//cols)*h
        sheet.paste(img,(x+(w-img.width)//2,y+(h-20-img.height)//2))
        d.text((x+6,y+h-19),str(i+1),font=f,fill='#ffeba9')
    sheet.save(target,quality=93)
def atlas(count,qa=None):
    image=Image.new('RGB',(SIZE,SIZE),'#1d2125')
    cells=[]
    for i in range(count):
        with Image.open(PICS / f'{i+1:02d}.webp') as im:
            focus=FOCUS.get(i+1,(.5,.38 if im.height>im.width else .5))
            cell=ImageOps.fit(im,(TILE,TILE),Image.Resampling.LANCZOS,centering=focus)
            cells.append(cell)
            image.paste(cell,((i%8)*TILE,(i//8)*TILE))
    write_web(image,PICS/'prints.webp',83,6)
    if qa: quick_sheet(cells,qa/'crops.jpg',True)
def process(source,count,qa):
    PICS.mkdir(parents=True,exist_ok=True)
    widths=[];seen=set();copies=[]
    for i,(name,raw) in enumerate(files(source),1):
        if i>count: raise ValueError('Input contains too many photos')
        seen.add(hashlib.sha256(raw).digest())
        im=decode(raw)
        widths.append(im.size)
        im.thumbnail((1920,1920),Image.Resampling.LANCZOS,reducing_gap=2)
        write_web(im,PICS / f'{i:02d}.webp',85)
        if qa:
            im.thumbnail((225,225))
            copies.append(im.copy())
        if i%5==0:print(f'Prepared {i} images.',flush=True)
    if len(widths)!=count:raise ValueError(f'Expected {count} images, got {len(widths)}')
    print('Distinct inputs',len(seen),'original sizes',Counter(widths))
    if qa: quick_sheet(copies,qa/'sheets.jpg')
def validate(count):
    wanted={f'{i+1:02d}.webp' for i in range(count)}|{'prints.webp'}
    if {p.name for p in PICS.iterdir()}!=wanted: raise ValueError('Unexpected file or missing photograph')
    for name in wanted:
        with Image.open(PICS/name) as im:
            im.load()
            if im.getexif() or any(im.info.get(k) for k in ('xmp','exif','icc_profile')):
                raise ValueError(f'Unexpected metadata for {name}')
    print('Validated',count,'photos and thumbnail sheet. Total KiB:',round(sum(p.stat().st_size for p in PICS.iterdir())/1024))
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('source',nargs='?',type=Path,help='Drive ZIP or directory')
    a.add_argument('--qa',type=Path,help='Optional private contact sheet folder, outside the site')
    a.add_argument('--count',type=int,default=50,choices=range(1,65))
    args=a.parse_args()
    if args.qa:
        if args.qa.resolve().is_relative_to(ROOT):a.error('Use a private folder outside the repository')
        args.qa.mkdir(parents=True,exist_ok=True)
    if args.source: process(args.source,args.count,args.qa)
    atlas(args.count,args.qa)
    validate(args.count)

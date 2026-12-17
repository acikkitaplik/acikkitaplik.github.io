"""Read the EPUB spine into editable text. Never serve imported HTML or assets."""
from io import BytesIO
from posixpath import dirname, join, normpath
from urllib.parse import unquote
from zipfile import ZipFile

from defusedxml.ElementTree import fromstring

from .model import Block, Page

SKIP = {'script','style','iframe','object','svg','math','img','audio','video','nav'}
KINDS = {'h1':'chapter','h2':'chapter','h3':'sub','h4':'sub','p':'body','li':'body',
         'blockquote':'quote','aside':'note','pre':'verse','footer':'running'}


def tag(node):
    return node.tag.split('}')[-1].lower()


def paragraphs(root):
    blocks = []
    buffer = []

    def flush(kind):
        text = ' '.join(''.join(buffer).split())
        if text:
            blocks.append(Block(kind=kind,text=text))
        buffer.clear()

    def walk(node,kind='body'):
        t=tag(node)
        if t in SKIP:
            return
        if t=='br':
            buffer.append(' ')
            return
        separate=t in KINDS or t in ('section','div','article')
        if separate:
            flush(kind)
        if kind not in ('note','preface','cover','quote'):
            kind=KINDS.get(t,kind)
        semantic=node.get('{http://www.idpf.org/2007/ops}type','').split()
        if 'cover' in semantic:
            kind='cover'
        elif 'preface' in semantic or 'foreword' in semantic:
            kind='preface'
        elif 'footnote' in semantic or 'endnote' in semantic:
            kind='note'
        elif kind=='chapter' and (node.text or '').strip().lower() in ('önsöz','ön söz','sunuş'):
            kind='preface'
        buffer.append(node.text or '')
        for child in node:
            walk(child,kind)
            buffer.append(child.tail or '')
        if separate:
            flush(kind)
    walk(root)
    flush('body')
    return blocks


def extract(content):
    with ZipFile(BytesIO(content)) as archive:
        remaining=32*1024*1024

        def xml(name):
            nonlocal remaining
            size=archive.getinfo(name).file_size
            remaining-=size
            if remaining<0 or size>8*1024*1024:
                raise ValueError('EPUB metni çok büyük.')
            return fromstring(archive.read(name))

        if archive.getinfo('mimetype').file_size > 64 or archive.read('mimetype').strip()!=b'application/epub+zip':
            raise ValueError('Geçersiz EPUB.')
        container=xml('META-INF/container.xml')
        opf=container.find('.//{*}rootfile').attrib['full-path']
        package=xml(opf)
        manifest={item.attrib['id']:item for item in package.findall('./{*}manifest/{*}item')}
        pages=[]
        for ref in package.findall('./{*}spine/{*}itemref'):
            item=manifest[ref.attrib['idref']]
            if item.get('media-type')!='application/xhtml+xml':
                continue
            path=normpath(join(dirname(opf),unquote(item.attrib['href'].split('#')[0])))
            doc=xml(path)
            body=doc.find('./{*}body')
            if body is None:
                continue
            blocks=paragraphs(body)
            if blocks:
                pages.append(Page(blocks=blocks))
        if not 1<=len(pages)<=1000:
            raise ValueError('EPUB içinde 1–1000 metin bölümü olmalı.')
        return pages

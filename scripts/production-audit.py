"""Inventory and evidence gates, never an art generator or an approval authority.

Default: audit candidates and declared mappings. --write: persist the report.
--release: additionally fail unless EVERY requirement has valid human approval
and hash-bound runtime evidence. Repeated cells cannot count as finished motion.
"""
from collections import Counter, defaultdict
from datetime import date
from functools import reduce
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
import sys

from PIL import Image, ImageChops, UnidentifiedImageError

ROOT = Path(__file__).resolve().parents[1]
REVISION = 'cebb58ac5231921af2e7979a5a00602106045480'
ANIMATED = {'human', 'legacy-human', 'enemy', 'boss-phase', 'skill-vfx', 'gear-overlay'}
DIRECTIONAL = {'human', 'legacy-human', 'gear-overlay'}
# A tiny edit must not turn a copied pose into a distinct animation frame.
# This is a conservative review blocker, not a measure of artistic quality.
NEAR_COPY_FRACTION = .02


def local(url, root=ROOT):
    if not isinstance(url, str) or not re.fullmatch(r'/art/[\w./-]+', url) or '..' in url.split('/'):
        raise ValueError(f'Unsafe asset URL: {url!r}')
    path = (root / 'public' / url.lstrip('/')).resolve()
    if not path.is_relative_to((root / 'public/art').resolve()):
        raise ValueError('Asset escapes art root')
    return path


def workspace_file(value, root=ROOT):
    """Evidence/consumer references must be real, nonempty, in-repository files."""
    if not isinstance(value, str) or not value or '\\' in value:
        return False
    relative = Path(value)
    if relative.is_absolute() or '..' in relative.parts:
        return False
    path = (root / relative).resolve()
    return path.is_relative_to(root.resolve()) and path.is_file() and path.stat().st_size > 0


def evidence_files(values, root=ROOT):
    return isinstance(values, list) and bool(values) and all(workspace_file(v, root) for v in values)


def positive(value):
    return type(value) is int and value > 0


def dimensions(value):
    return isinstance(value, list) and len(value) == 2 and all(positive(n) for n in value)


def row_count(value):
    if isinstance(value, list):
        return len(value) if value and all(isinstance(v, str) and v for v in value) and len(set(value)) == len(value) else 0
    return value if positive(value) else 0


def inspect(path, metadata, animated=False):
    """Inspect native cells without modifying them. Ignore hidden RGB in hashes."""
    errors, duplicates, near_copies, duplicate_rows = [], [], [], []
    result = {'structuralErrors': errors, 'duplicateCells': duplicates,
              'nearDuplicateCells': near_copies, 'duplicateRows': duplicate_rows}
    try:
        with Image.open(path) as image:
            im = image.convert('RGBA')
            result.update(size=list(im.size), mode=image.mode, sha256=sha256(path.read_bytes()).hexdigest())
            # Premultiplication makes invisible RGB edits irrelevant to both gates.
            result['visibleSha256'] = sha256(im.convert('RGBa').tobytes() + str(im.size).encode()).hexdigest()
            if not im.getchannel('A').getbbox():
                errors.append('empty alpha')
            if 'size' in metadata:
                if not dimensions(metadata['size']):
                    errors.append('invalid size metadata')
                elif list(im.size) != metadata['size']:
                    errors.append(f'dimensions {list(im.size)}, expected {metadata["size"]}')
            cell, frames = metadata.get('cell'), metadata.get('frames', 1)
            rows = row_count(metadata.get('rows', 1))
            if animated and (not cell or not positive(frames) or frames < 2):
                errors.append('animated requirement needs cell dimensions and multiple distinct frames')
            if cell:
                if not dimensions(cell) or not positive(frames) or not rows:
                    errors.append('invalid frame grid metadata')
                    return result
                w, h = cell
                if im.size != (w * frames, h * rows):
                    errors.append('frame grid mismatch')
                    return result
                row_hashes = {}
                for row in range(rows):
                    seen, cells, digests = {}, [], []
                    for frame in range(frames):
                        crop = im.crop((frame * w, row * h, (frame + 1) * w, (row + 1) * h)).convert('RGBa')
                        if not crop.getchannel('a').getbbox():
                            errors.append(f'empty cell {row}:{frame}')
                        digest = sha256(crop.tobytes()).hexdigest()
                        if digest in seen:
                            duplicates.append(f'{row}:{frame}={row}:{seen[digest]}')
                        else:
                            seen[digest] = frame
                            if animated:
                                for previous, prior in enumerate(cells):
                                    # Count changed visible pixels, not transparent padding.
                                    diff = reduce(ImageChops.lighter, ImageChops.difference(crop, prior).split())
                                    changed = w * h - diff.histogram()[0]
                                    union = ImageChops.lighter(crop.getchannel('a'), prior.getchannel('a'))
                                    occupied = w * h - union.histogram()[0]
                                    if occupied and changed / occupied <= NEAR_COPY_FRACTION:
                                        near_copies.append({'cells': f'{row}:{frame}~{row}:{previous}',
                                                            'changedFraction': round(changed / occupied, 6)})
                                        break
                        cells.append(crop)
                        digests.append(digest)
                    row_digest = sha256(''.join(digests).encode()).hexdigest()
                    if row_digest in row_hashes:
                        duplicate_rows.append(f'{row}={row_hashes[row_digest]}')
                    else:
                        row_hashes[row_digest] = row
            elif not dimensions(metadata.get('size')) and not animated:
                errors.append('static mapping needs explicit dimensions')
    except (OSError, ValueError, UnidentifiedImageError) as error:
        errors.append(f'unreadable image: {error}')
    return result


def mapping_metadata(requirement, mapped):
    metadata = dict(requirement.get('metadata', {}))
    if mapped:
        overrides = mapped.get('metadata', {})
        if not isinstance(overrides, dict):
            raise ValueError('mapped metadata must be an object')
        metadata.update(overrides)
        if 'size' in mapped:
            metadata['size'] = mapped['size']
    return metadata


def mapping_errors(requirement, mapped, metadata):
    errors = []
    expected = requirement.get('metadata', {})
    if requirement['group'] in ANIMATED:
        if not positive(metadata.get('frames')) or metadata['frames'] < expected.get('frames', 2):
            errors.append('mapping reduces the required frame coverage')
        if row_count(metadata.get('rows', 1)) < row_count(expected.get('rows', 1)):
            errors.append('mapping reduces the required directional coverage')
        if requirement['group'] in DIRECTIONAL and metadata.get('rows') != expected.get('rows'):
            errors.append('directional row semantics changed')
        if 'footPad' in expected and metadata.get('footPad') != expected['footPad']:
            errors.append('foot anchor changed')
    changed = any(k in expected and metadata.get(k) != expected[k] for k in ('size', 'cell'))
    if (changed or mapped.get('url') != requirement['path']) and not mapped.get('adaptation'):
        errors.append('replacement path/dimensions need an explicit adaptation rationale')
    return errors


def valid_approval(mapped, record, root):
    review = mapped.get('review', {})
    reasons = []
    if review.get('status') != 'approved':
        return 'pending', reasons
    if review.get('reviewerType') != 'human' or not review.get('reviewer'):
        reasons.append('approval requires an identified human reviewer')
    if not review.get('date') or review.get('assetSha256') != record.get('sha256'):
        reasons.append('approval is undated or belongs to a different asset revision')
    if not evidence_files(review.get('evidence'), root) or not {1, 2}.issubset(set(review.get('scales', []))):
        reasons.append('approval needs in-repository native-size and 2x evidence')
    if not mapped.get('source') or not mapped.get('rights'):
        reasons.append('provenance/rights basis missing')
    if record.get('structuralErrors') or record.get('motionErrors') or record.get('duplicateAssetWith'):
        reasons.append('structural/motion/duplicate-asset blockers cannot be waived by approval')
    return ('invalid' if reasons else 'approved'), reasons


def runtime_evidence(mapped, record, root):
    runtime = mapped.get('runtimeVerification', {})
    if runtime.get('status') != 'verified':
        return False, []
    reasons = []
    if runtime.get('assetSha256') != record.get('sha256') or not runtime.get('date'):
        reasons.append('runtime evidence is undated or belongs to a different asset revision')
    if not evidence_files(runtime.get('evidence'), root):
        reasons.append('runtime evidence files missing or unsafe')
    consumers = runtime.get('consumers')
    if not isinstance(consumers, list) or not consumers or not all(
            isinstance(c, dict) and workspace_file(c.get('path'), root) and c.get('usage') for c in consumers):
        reasons.append('runtime consumer paths/usage missing')
    tests = runtime.get('tests')
    if not isinstance(tests, list) or not tests or not all(
            isinstance(t, dict) and workspace_file(t.get('path'), root) and t.get('case') for t in tests):
        reasons.append('runtime test paths/cases missing')
    return not reasons and record['filePresent'] and not record.get('structuralErrors'), reasons


def audit(root=ROOT):
    root = Path(root)
    catalog = json.loads((root / 'docs/production-assets.json').read_text())
    manifest_path = root / 'public/art/production/manifest.json'
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {'assets': {}}
    actual, rows, errors, keys = manifest['assets'], [], [], set()
    for requirement in catalog['requirements']:
        key = f'{requirement["group"]}/{requirement["id"]}'
        if key in keys:
            errors.append(f'Duplicate requirement {key}')
        keys.add(key)
        mapped = actual.get(key)
        url = mapped.get('url') if mapped else requirement['path']
        record = {'requirement': key, 'url': url, 'filePresent': False, 'approval': 'pending',
                  'runtimeVerified': False, 'complete': False, 'motionErrors': []}
        try:
            file = local(url, root)
            record['filePresent'] = file.is_file()
            metadata = mapping_metadata(requirement, mapped)
            if record['filePresent']:
                record.update(inspect(file, metadata, requirement['group'] in ANIMATED))
            if mapped:
                record.setdefault('structuralErrors', []).extend(mapping_errors(requirement, mapped, metadata))
                if not record['filePresent']:
                    errors.append(f'Mapped production file missing: {key}')
                for issue in record.get('structuralErrors', []):
                    errors.append(f'{key}: {issue}')
            if requirement['group'] in ANIMATED:
                if record.get('duplicateCells'):
                    record['motionErrors'].append('duplicate cells are not distinct motion; use timed frame references for holds')
                if record.get('nearDuplicateCells'):
                    record['motionErrors'].append('near-copy cells do not establish distinct motion')
                if requirement['group'] in DIRECTIONAL and record.get('duplicateRows'):
                    record['motionErrors'].append('copied directional rows')
        except (ValueError, TypeError, KeyError) as error:
            record['structuralErrors'] = [str(error)]
            errors.append(f'{key}: {error}')
        rows.append(record)
    # Two copied atlases cannot satisfy two distinct authored requirements. Only
    # declared mappings participate; candidates are not silently counted as final.
    hashes = defaultdict(list)
    for record in rows:
        if record['requirement'] in actual and record.get('visibleSha256'):
            hashes[record['visibleSha256']].append(record)
    for matches in hashes.values():
        if len(matches) > 1:
            for record in matches:
                record['duplicateAssetWith'] = [r['requirement'] for r in matches if r is not record]
    for record in rows:
        mapped = actual.get(record['requirement'])
        if mapped:
            record['approval'], approval_errors = valid_approval(mapped, record, root)
            record['runtimeVerified'], runtime_errors = runtime_evidence(mapped, record, root)
            record['evidenceErrors'] = approval_errors + runtime_errors
            errors.extend(f'{record["requirement"]}: {issue}' for issue in record['evidenceErrors'])
        record['complete'] = bool(record['filePresent'] and not record.get('structuralErrors')
                                  and not record['motionErrors'] and not record.get('duplicateAssetWith')
                                  and record['approval'] == 'approved' and record['runtimeVerified'])
    for key in sorted(set(actual) - keys):
        errors.append(f'Unknown production requirement: {key}')
    if dict(Counter(r['group'] for r in catalog['requirements'])) != catalog['counts']:
        errors.append('Catalog counts do not match requirements')
    counts = {'requirements': len(rows), 'present': sum(r['filePresent'] for r in rows),
              'humanApproved': sum(r['approval'] == 'approved' for r in rows),
              'runtimeVerified': sum(r['runtimeVerified'] for r in rows),
              'motionBlocked': sum(bool(r['motionErrors']) for r in rows),
              'complete': sum(r['complete'] for r in rows), 'remaining': sum(not r['complete'] for r in rows)}
    return {'schema': 2, 'date': date.today().isoformat(), 'sourceRevision': REVISION, 'counts': counts,
            'notes': ['Presence, human visual approval and runtime evidence are independent gates.',
                      'Duplicate/near-copy animation cells and copied directional rows block completion. Holds should reference timed frames, not duplicate pixels.',
                      'Evidence is bound to the exact file SHA-256; edits invalidate earlier acceptance.',
                      'Automated structural success is not human art acceptance or a production release.'],
            'errors': errors, 'requirements': rows}


def release_ready(report):
    return not report['errors'] and report['counts']['remaining'] == 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--release', action='store_true')
    args = parser.parse_args()
    try:
        report = audit()
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(f'ERROR: cannot audit production inventory: {error}', file=sys.stderr)
        sys.exit(1)
    if args.write:
        (ROOT / 'docs/production-status.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report['counts'], indent=2))
    for error in report['errors']:
        print('ERROR:', error)
    if report['errors'] or args.release and not release_ready(report):
        if args.release:
            print('BLOCKED: production release requirements remain incomplete.')
        sys.exit(1)
    print('PASS: inventory audited. Production release approval is NOT implied.')

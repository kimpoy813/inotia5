"""Isolated synthetic fixtures for the release gate, not real art approvals.
Run with: python -m unittest discover -s tests -p 'test_production_audit.py'
"""
from copy import deepcopy
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image, ImageDraw

SPEC = importlib.util.spec_from_file_location('production_audit', Path(__file__).resolve().parents[1] / 'scripts/production-audit.py')
AUDIT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(AUDIT)


class ProductionAuditTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        for folder in ['docs/review', 'public/art/production', 'src/ui', 'tests']:
            (self.root / folder).mkdir(parents=True, exist_ok=True)
        for path in ['docs/review/native.txt', 'docs/review/double.txt', 'docs/review/runtime.txt', 'src/ui/controls.ts', 'tests/runtime.spec.ts']:
            (self.root / path).write_text('Synthetic gate-test fixture, not production evidence.\n')
        self.file = self.root / 'public/art/production/control.png'
        Image.new('RGBA', (12, 12), (80, 100, 120, 255)).save(self.file)
        self.requirement = {'group': 'mobile-ui', 'id': 'control', 'path': '/art/production/control.png', 'metadata': {'size': [12, 12]}}
        self.key = 'mobile-ui/control'
        self.mapped = {'url': self.requirement['path'], 'metadata': {'size': [12, 12]},
                       'source': 'Synthetic test artwork', 'rights': {'basis': 'test-only original'},
                       'review': {'status': 'pending'}}

    def tearDown(self):
        self.temp.cleanup()

    def approve(self):
        digest = sha256(self.file.read_bytes()).hexdigest()
        self.mapped['review'] = {'status': 'approved', 'reviewerType': 'human', 'reviewer': 'Synthetic fixture only',
                                 'date': '2026-12-09', 'assetSha256': digest, 'scales': [1, 2],
                                 'evidence': ['docs/review/native.txt', 'docs/review/double.txt']}
        self.verify_runtime()

    def verify_runtime(self):
        self.mapped['runtimeVerification'] = {'status': 'verified', 'date': '2026-12-09',
            'assetSha256': sha256(self.file.read_bytes()).hexdigest(), 'evidence': ['docs/review/runtime.txt'],
            'consumers': [{'path': 'src/ui/controls.ts', 'usage': 'synthetic test fixture'}],
            'tests': [{'path': 'tests/runtime.spec.ts', 'case': 'synthetic release-gate fixture'}]}

    def report(self, requirements=None, assets=None):
        requirements = requirements if requirements is not None else [self.requirement]
        assets = assets if assets is not None else {self.key: self.mapped}
        counts = dict(AUDIT.Counter(r['group'] for r in requirements))
        (self.root / 'docs/production-assets.json').write_text(json.dumps({'requirements': requirements, 'counts': counts}))
        (self.root / 'public/art/production/manifest.json').write_text(json.dumps({'assets': assets}))
        return AUDIT.audit(self.root)

    def animate(self, duplicate=False, near=False, copied_rows=False):
        self.requirement = {'group': 'human', 'id': 'figure', 'path': '/art/production/control.png',
                            'metadata': {'cell': [12, 12], 'frames': 2, 'rows': ['south', 'north'], 'footPad': 3}}
        self.key = 'human/figure'
        self.mapped['metadata'] = deepcopy(self.requirement['metadata'])
        image = Image.new('RGBA', (24, 24))
        colors = [(100, 70, 20, 255), (130, 90, 40, 255), (80, 120, 170, 255), (90, 160, 130, 255)]
        for row in range(2):
            for frame in range(2):
                color = colors[(0 if copied_rows else row) * 2 + (0 if duplicate or near else frame)]
                draw = ImageDraw.Draw(image)
                draw.rectangle((frame * 12 + 1, row * 12 + 1, frame * 12 + 10, row * 12 + 10), fill=color)
                if near and frame:
                    image.putpixel((frame * 12 + 4, row * 12 + 4), (250, 250, 240, 255))
        image.save(self.file)

    def test_presence_and_runtime_are_not_approval(self):
        self.verify_runtime()
        report = self.report()
        self.assertEqual(report['counts']['present'], 1)
        self.assertEqual(report['counts']['runtimeVerified'], 1)
        self.assertEqual(report['counts']['humanApproved'], 0)
        self.assertEqual(report['counts']['complete'], 0)
        self.assertFalse(AUDIT.release_ready(report))
        self.assertEqual(report['errors'], [])

    def test_hash_bound_human_and_runtime_evidence_can_satisfy_static_requirement(self):
        self.approve()
        report = self.report()
        self.assertTrue(AUDIT.release_ready(report), report['errors'])
        self.assertEqual(report['counts']['complete'], 1)

    def test_edits_invalidate_both_review_and_runtime_evidence(self):
        self.approve()
        image = Image.open(self.file).convert('RGBA')
        image.putpixel((1, 1), (255, 255, 255, 255))
        image.save(self.file)
        report = self.report()
        self.assertEqual(report['requirements'][0]['approval'], 'invalid')
        self.assertFalse(report['requirements'][0]['runtimeVerified'])
        self.assertFalse(AUDIT.release_ready(report))

    def test_agent_inspection_cannot_be_substituted_for_human_approval(self):
        self.approve()
        self.mapped['review']['reviewerType'] = 'automated'
        report = self.report()
        self.assertEqual(report['requirements'][0]['approval'], 'invalid')
        self.assertTrue(any('human reviewer' in e for e in report['errors']))

    def test_unsafe_evidence_urls_and_symlinks_do_not_escape_root(self):
        self.approve()
        for path in ['/etc/hosts', '../outside', 'docs/../../outside', 'docs\\outside', 'https://example.com/evidence']:
            self.mapped['review']['evidence'] = [path]
            self.assertEqual(self.report()['requirements'][0]['approval'], 'invalid')
        for url in ['https://example.com/a.png', '/art/../x.png', '/art/a\\b.png', '/art/a.png?token=1']:
            with self.assertRaises(ValueError):
                AUDIT.local(url, self.root)
        (self.root / 'public/art/escape').symlink_to(Path('/tmp'), target_is_directory=True)
        with self.assertRaises(ValueError):
            AUDIT.local('/art/escape/test.png', self.root)

    def test_unknown_and_duplicate_requirement_keys_fail_closed(self):
        self.assertTrue(any('Unknown production' in e for e in self.report(assets={'wrong/key': self.mapped})['errors']))
        self.assertTrue(any('Duplicate requirement' in e for e in self.report(requirements=[self.requirement, self.requirement])['errors']))
        # IDs only need to be unique inside their group.
        other = {**self.requirement, 'group': 'feature'}
        self.assertFalse(any('Duplicate requirement' in e for e in self.report(requirements=[self.requirement, other], assets={})['errors']))

    def test_structural_dimensions_alpha_and_cells_are_enforced(self):
        self.mapped['metadata']['size'] = [11, 12]
        self.mapped['adaptation'] = 'Intentional test mismatch'
        self.assertTrue(self.report()['errors'])
        Image.new('RGBA', (12, 12)).save(self.file)
        result = AUDIT.inspect(self.file, {'size': [12, 12]})
        self.assertIn('empty alpha', result['structuralErrors'])
        self.animate()
        image = Image.open(self.file).convert('RGBA')
        image.paste((0, 0, 0, 0), (0, 0, 12, 12))
        image.save(self.file)
        self.assertIn('empty cell 0:0', AUDIT.inspect(self.file, self.mapped['metadata'], True)['structuralErrors'])

    def test_duplicate_animation_cells_block_even_claimed_human_approval(self):
        self.animate(duplicate=True)
        self.approve()
        record = self.report()['requirements'][0]
        self.assertTrue(record['duplicateCells'])
        self.assertTrue(record['motionErrors'])
        self.assertEqual(record['approval'], 'invalid')
        self.assertFalse(record['complete'])

    def test_invisible_rgb_cannot_disguise_a_duplicate_cell(self):
        self.animate(duplicate=True)
        image = Image.open(self.file).convert('RGBA')
        image.putpixel((12, 0), (250, 100, 40, 0))
        image.save(self.file)
        result = AUDIT.inspect(self.file, self.mapped['metadata'], True)
        self.assertIn('0:1=0:0', result['duplicateCells'])

    def test_one_pixel_changes_cannot_inflate_motion_counts(self):
        self.animate(near=True)
        self.approve()
        record = self.report()['requirements'][0]
        self.assertFalse(record['duplicateCells'])
        self.assertTrue(record['nearDuplicateCells'])
        self.assertEqual(record['approval'], 'invalid')

    def test_copied_directions_and_static_remapping_do_not_satisfy_motion(self):
        self.animate(copied_rows=True)
        self.approve()
        self.assertTrue(self.report()['requirements'][0]['duplicateRows'])
        self.mapped['metadata']['frames'] = 1
        self.assertTrue(any('frame coverage' in e for e in self.report()['errors']))
        self.mapped['metadata'] = {**self.requirement['metadata'], 'rows': ['south']}
        self.assertTrue(any('directional coverage' in e for e in self.report()['errors']))
        self.mapped['metadata'] = {**self.requirement['metadata'], 'footPad': 0}
        self.assertTrue(any('foot anchor' in e for e in self.report()['errors']))

    def test_distinct_motion_still_needs_both_acceptance_gates(self):
        self.animate()
        record = self.report()['requirements'][0]
        self.assertEqual(record['motionErrors'], [])
        self.assertFalse(record['complete'])
        self.approve()
        self.assertTrue(AUDIT.release_ready(self.report()))

    def test_copied_files_cannot_count_as_different_requirements(self):
        self.approve()
        other = {**self.requirement, 'id': 'other'}
        mapping = deepcopy(self.mapped)
        mapping['adaptation'] = 'Duplicate synthetic file for gate test'
        report = self.report(requirements=[self.requirement, other], assets={self.key: self.mapped, 'mobile-ui/other': mapping})
        self.assertEqual(report['counts']['complete'], 0)
        self.assertEqual(report['requirements'][0]['duplicateAssetWith'], ['mobile-ui/other'])

    def test_deleted_evidence_consumers_and_tests_invalidate_runtime_verification(self):
        self.verify_runtime()
        for path in ['docs/review/runtime.txt', 'src/ui/controls.ts', 'tests/runtime.spec.ts']:
            with self.subTest(path=path):
                file = self.root / path
                content = file.read_text()
                file.unlink()
                self.assertFalse(self.report()['requirements'][0]['runtimeVerified'])
                file.write_text(content)

    def test_replacement_requires_explanation_and_exact_dimensions(self):
        replacement = self.root / 'public/art/production/replacement.png'
        Image.new('RGBA', (16, 16), (80, 100, 120, 255)).save(replacement)
        self.mapped['url'] = '/art/production/replacement.png'
        self.mapped['metadata']['size'] = [16, 16]
        self.assertTrue(any('adaptation rationale' in e for e in self.report()['errors']))
        self.mapped['adaptation'] = 'Larger test control with documented consumer sizing'
        self.assertEqual(self.report()['errors'], [])


if __name__ == '__main__':
    unittest.main()

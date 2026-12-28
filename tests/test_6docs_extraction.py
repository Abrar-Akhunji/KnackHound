"""Regression checks for faithful, complete public-page extraction."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("sixdocs", ROOT / "scripts/build-6docs-skill.py")
sixdocs = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(sixdocs)


def block(kind, title="", children=None):
    return {"value": {"type": kind, "properties": {"title": [[title]]}, "content": children or []}}


class SixDocsExtractionTests(unittest.TestCase):
    def setUp(self):
        # CI uses a synthetic page with the same mapping and no source prose.
        # An authorized local backup can exercise the original snapshot as well.
        self.original = os.environ.get("KNACKHOUND_PRIVATE_6DOCS")
        if self.original:
            self.dest = Path(self.original)
            self.snapshot = json.loads((self.dest / "references/source-page.json").read_text())
            return
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dest = Path(tmp.name)
        (self.dest / "SOURCE.json").write_text("{}")
        ids = sixdocs.EXPECTED_CODE_BLOCK_IDS
        blocks = {sixdocs.PAGE_ID: block("page", "Example", ["intro", *ids]), "intro": block("text")}
        blocks["intro"]["value"]["properties"]["title"] = [["Important", [["b"]]], [" sample"], ["file", [["c"]]]]
        blocks.update({key: block("code", f"Sample {index}") for index, key in enumerate(ids)})
        self.snapshot = {"cursor": {"stack": []}, "recordMap": {"block": blocks}}
        sixdocs.write_extraction(self.snapshot, self.dest)

    def test_saved_page_and_every_generated_file_match_ledger(self):
        guide, codes, blocks = sixdocs.render(self.snapshot["recordMap"], return_ledger=True)
        self.assertTrue(guide.startswith("# The 6 Documents You Need Before Vibe Coding Any App\n" if self.original else "# Example\n"))
        self.assertEqual(len(blocks), 82 if self.original else 19)
        self.assertEqual(len(codes), 17)
        self.assertEqual(guide, (self.dest / "references/full-guide.md").read_text())
        ledger = json.loads((self.dest / "references/extraction.json").read_text())
        self.assertEqual(ledger["blocks"], blocks)
        for rel, expected_hash in ledger["files"].items():
            self.assertEqual(hashlib.sha256((self.dest / rel).read_bytes()).hexdigest(), expected_hash, rel)
        for rel, text in codes:
            self.assertEqual((self.dest / rel).read_text(), text.rstrip("\n") + "\n", rel)
        source = json.loads((self.dest / "SOURCE.json").read_text())
        self.assertEqual(source["extraction"]["snapshotSha256"], ledger["snapshotSha256"])

    def test_source_annotations_survive_rendering(self):
        guide, _ = sixdocs.render(self.snapshot["recordMap"])
        if not self.original:
            self.assertIn("**Important** sample`file`", guide)
            return
        self.assertRegex(guide, r"\*\*[^*\n]+\*\*")
        self.assertRegex(guide, r"`[^`\n]+\.md`")

    def test_unlicensed_page_cannot_be_written_to_catalog(self):
        with self.assertRaisesRegex(ValueError, "outside the repository"):
            sixdocs.write_extraction(self.snapshot, ROOT / "skills/planning/vibe-planning-6docs")

    def test_missing_or_unsupported_block_fails_instead_of_silently_omitting_it(self):
        records = {"block": {"root": block("page", "Title", ["missing"])}}
        with self.assertRaisesRegex(ValueError, "Missing referenced block"):
            sixdocs.render(records, page_id="root", codefile_map={})
        records["block"]["missing"] = block("image", "Important image")
        with self.assertRaisesRegex(ValueError, "Unsupported block type"):
            sixdocs.render(records, page_id="root", codefile_map={})
        with self.assertRaisesRegex(ValueError, "Unsupported Notion annotation"):
            sixdocs.rich_text([["text", [["unknown"]]]])

    def test_paginated_fetch_merges_all_chunks(self):
        requests = []
        def loader(cursor, number):
            requests.append((cursor, number))
            if number == 0:
                return {"cursor": {"stack": [{"id": "next"}]}, "recordMap": {"block": {"root": block("page", "Title", ["child"])}}}
            return {"cursor": {"stack": []}, "recordMap": {"block": {"child": block("text", "Last page")}}}
        data = sixdocs.fetch(loader)
        guide, _ = sixdocs.render(data["recordMap"], page_id="root", codefile_map={})
        self.assertIn("Last page", guide)
        self.assertEqual(len(data["chunks"]), 2)
        self.assertEqual(requests[1], ({"stack": [{"id": "next"}]}, 1))

    def test_repeated_or_missing_cursor_fails(self):
        response = {"cursor": {"stack": [{"id": "stuck"}]}, "recordMap": {"block": {}}}
        with self.assertRaisesRegex(ValueError, "cursor repeated"):
            sixdocs.fetch(lambda *_: response)
        with self.assertRaisesRegex(ValueError, "valid pagination cursor"):
            sixdocs.fetch(lambda *_: {"recordMap": {"block": {}}})

    def test_incomplete_snapshot_does_not_write_partial_files(self):
        self.snapshot["cursor"] = {"stack": [{"id": "remaining"}]}
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaisesRegex(ValueError, "unfinished pagination"):
                sixdocs.write_extraction(self.snapshot, Path(tmp))
            self.assertEqual(list(Path(tmp).iterdir()), [])

    def test_code_mapping_change_requires_review(self):
        with self.assertRaisesRegex(ValueError, "Unmapped code block"):
            sixdocs.render(self.snapshot["recordMap"], codefile_map={})
        records = {"block": {"root": block("page", "Title")}}
        with self.assertRaisesRegex(ValueError, "Expected 17 code blocks"):
            sixdocs.render(records, page_id="root")

    def test_code_block_identity_change_requires_review(self):
        records = self.snapshot["recordMap"]["block"]
        original_id = sixdocs.EXPECTED_CODE_BLOCK_IDS[0]
        records["new-code-id"] = records.pop(original_id)
        for wrapper in records.values():
            value = sixdocs.value(wrapper)
            value["content"] = ["new-code-id" if x == original_id else x for x in value.get("content", [])]
        with self.assertRaisesRegex(ValueError, "Code block order or identity changed"):
            sixdocs.render(self.snapshot["recordMap"])


if __name__ == "__main__":
    unittest.main()

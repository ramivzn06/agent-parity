from tempfile import TemporaryDirectory
import unittest
from fleet.batch import Path, compare, hashlib, json, jobs


class BatchTests(unittest.TestCase):
    def test_evidence(self):
        root = Path(__file__).parent
        r = json.loads((root / "requests.json").read_text())
        patch = (root.parent / "evidence/requests2/model.patch").read_bytes()
        self.assertEqual(r["patchSha256"], hashlib.sha256(patch).hexdigest())
        self.assertEqual(r["status"], "ungraded")
        self.assertEqual(r["candidate"]["tests"], r["baseline"]["tests"])
        self.assertTrue(r["candidate"]["networkBlocked"])
        self.assertEqual(len(r["baseline"]["tests"]["PASS_TO_PASS"]["success"]), 81)

    def test_scope_and_limit(self):
        with TemporaryDirectory() as name:
            path = Path(name)
            for agent in ("a", "b"):
                (path / agent).mkdir()
                (path / agent / "psf__requests-2317.patch").touch()
            self.assertEqual(len(jobs(path, 1)), 1)
            (path / "a" / "hidden.patch").touch()
            with self.assertRaises(ValueError):
                jobs(path, 5)

    def test_baseline_gate(self):
        def result(status, fixed, stable):
            return dict(image="id", base_commit="base", status=status, tests={
                "FAIL_TO_PASS": dict(success=["x"] if fixed else [], failure=[] if fixed else ["x"]),
                "PASS_TO_PASS": dict(success=["y"] if stable else [], failure=[] if stable else ["y"])})
        for fixed, stable, expected in ((False, True, "passed"), (True, True, "ungraded"),
                                        (False, False, "ungraded")):
            r = compare("key", "agent", b"diff", result("passed", True, True),
                        result("failed", fixed, stable))
            self.assertEqual(r["status"], expected)
